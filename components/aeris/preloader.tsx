import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  markPreloaderReveal,
  requestIdleOnce,
  runAllPreloadTasks,
  runFrameStabilityGate,
} from "@/lib/preload";

gsap.registerPlugin(ScrollTrigger);

// Tweakable timing & smoothness gate constants
export const MIN_TIME = 2800;
export const MAX_TIME = 10000;
export const GATE_MEDIAN_MS = 18;
const GATE_SPIKE_MS = 40;
const GATE_MAX_WAIT_MS = 1500;
const HOLD_AT_100_MS = 250;

type PreloaderPhase = "loading" | "gate" | "exiting" | "done";

const BRAND_LETTERS = ["A", "E", "R", "I", "S"] as const;
const SUBTITLE_TEXT = "PRIVATE JET CHARTER";

const BG_COLOR = "#08090B";
const IVORY = "#F4EFE6";

function GateWordmark({
  isDuplicate = false,
  isHiddenMirror = false,
  charRefs,
  subtitleRef,
}: {
  isDuplicate?: boolean;
  isHiddenMirror?: boolean;
  charRefs?: { current: (HTMLSpanElement | null)[] };
  subtitleRef?: { current: HTMLParagraphElement | null };
}) {
  return (
    <div className="flex flex-col items-center justify-center px-4 text-center">
      <div
        aria-label={isDuplicate || isHiddenMirror ? undefined : "AERIS"}
        aria-hidden={isDuplicate || isHiddenMirror ? true : undefined}
        style={{
          fontFamily: '"Hanken Grotesk", ui-sans-serif, system-ui, sans-serif',
          fontWeight: 500,
          textTransform: "uppercase",
          fontSize: "clamp(84px, 24vw, 380px)",
          lineHeight: 0.85,
          color: IVORY,
        }}
        className="flex items-baseline justify-center whitespace-nowrap"
      >
        {BRAND_LETTERS.map((letter, idx) => (
          <span
            key={idx}
            style={{
              paddingTop: "0.2em",
              paddingBottom: "0.2em",
              paddingLeft: "0.01em",
              paddingRight: "0.01em",
              marginTop: "-0.2em",
              marginBottom: "-0.2em",
              marginLeft: "-0.01em",
              marginRight: idx < BRAND_LETTERS.length - 1 ? "calc(0.02em - 0.01em)" : "-0.01em",
            }}
            className="inline-block overflow-hidden align-top"
          >
            <span
              ref={
                charRefs
                  ? (el) => {
                      charRefs.current[idx] = el;
                    }
                  : undefined
              }
              className="inline-block"
            >
              {letter}
            </span>
          </span>
        ))}
      </div>

      <p
        ref={
          subtitleRef
            ? (el) => {
                subtitleRef.current = el;
              }
            : undefined
        }
        style={{
          fontSize: "11px",
          letterSpacing: "0.32em",
          color: "rgba(244, 239, 230, 0.55)",
          lineHeight: 1.2,
        }}
        className="mt-5 sm:mt-7 font-medium uppercase"
      >
        {SUBTITLE_TEXT}
      </p>
    </div>
  );
}

export function Preloader() {
  const [phase, setPhase] = useState<PreloaderPhase>("loading");
  const [percent, setPercent] = useState(0);
  const [reducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const leftLayerRef = useRef<HTMLDivElement>(null);
  const rightLayerRef = useRef<HTMLDivElement>(null);

  const leftCharRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const rightCharRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const leftSubtitleRef = useRef<HTMLParagraphElement | null>(null);
  const rightSubtitleRef = useRef<HTMLParagraphElement | null>(null);

  const seamPxRef = useRef<number>(
    typeof window !== "undefined" ? Math.round(window.innerWidth / 2) : 640,
  );
  const seamFrozenRef = useRef(false);

  // Measure initial seam before first browser paint
  useLayoutEffect(() => {
    if (phase === "done") return;
    const root = rootRef.current;
    const eEl = leftCharRefs.current[1];
    const rEl = leftCharRefs.current[2];
    if (root && eEl && rEl) {
      const eRect = eEl.getBoundingClientRect();
      const rRect = rEl.getBoundingClientRect();
      if (eRect.width > 0 && rRect.width > 0) {
        const seam = Math.round((eRect.right + rRect.left) / 2);
        seamPxRef.current = seam;
        root.style.setProperty("--seam", `${seam}px`);
      }
    }
  }, [phase]);

  useEffect(() => {
    if (phase === "done") return;

    const mountTime = performance.now();

    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);

    document.documentElement.style.overflow = "hidden";

    const restoreScroll = () => {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    };

    let disposed = false;
    let exitStarted = false;
    let completed = false;
    let targetWeighted = 0;
    let displayed = 0;
    let tasksSettled = false;
    let gateStarted = false;
    let gateCleared = false;
    let rafId = 0;
    let bootRemoveRaf1 = 0;
    let bootRemoveRaf2 = 0;
    let maxTimer = 0;
    let exitDelayTimer = 0;

    const abortController = new AbortController();
    let introTl: gsap.core.Timeline | null = null;
    let exitTl: gsap.core.Timeline | null = null;

    // Remove static HTML boot element once real preloader has mounted & painted its first frame
    bootRemoveRaf1 = window.requestAnimationFrame(() => {
      bootRemoveRaf2 = window.requestAnimationFrame(() => {
        if (disposed) return;
        const bootEl = document.getElementById("aeris-boot");
        if (bootEl) bootEl.remove();
      });
    });

    const measureSeam = () => {
      if (disposed || seamFrozenRef.current) return;
      const root = rootRef.current;
      const eEl = leftCharRefs.current[1];
      const rEl = leftCharRefs.current[2];
      if (!root || !eEl || !rEl) return;
      const eRect = eEl.getBoundingClientRect();
      const rRect = rEl.getBoundingClientRect();
      if (eRect.width > 0 && rRect.width > 0) {
        const seam = Math.round((eRect.right + rRect.left) / 2);
        seamPxRef.current = seam;
        root.style.setProperty("--seam", `${seam}px`);
      }
    };

    measureSeam();

    const ro = new ResizeObserver(() => {
      measureSeam();
    });
    if (rootRef.current) {
      ro.observe(rootRef.current);
    }

    const onWindowResize = () => {
      measureSeam();
    };
    window.addEventListener("resize", onWindowResize, { passive: true });

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        measureSeam();
      });
    }

    const finish = () => {
      if (disposed || completed) return;
      completed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(maxTimer);
      window.clearTimeout(exitDelayTimer);

      if (leftLayerRef.current) leftLayerRef.current.style.willChange = "auto";
      if (rightLayerRef.current) rightLayerRef.current.style.willChange = "auto";

      restoreScroll();
      setPhase("done");

      void requestIdleOnce(500).then(() => {
        try {
          ScrollTrigger.refresh();
        } catch {
          // ignore
        }
      });
    };

    const startExit = () => {
      if (disposed || exitStarted) return;
      exitStarted = true;
      seamFrozenRef.current = true;
      ro.disconnect();

      const root = rootRef.current;
      const leftLayer = leftLayerRef.current;
      const rightLayer = rightLayerRef.current;

      // Remove root underlay immediately so it never blocks the hero once doors part
      if (root) {
        root.style.backgroundColor = "transparent";
      }

      setPhase("exiting");
      setPercent(100);

      if (!root || !leftLayer || !rightLayer) {
        markPreloaderReveal();
        try {
          window.dispatchEvent(new Event("aeris:reveal"));
        } catch {
          // ignore
        }
        finish();
        return;
      }

      if (reducedMotion) {
        markPreloaderReveal();
        try {
          window.dispatchEvent(new Event("aeris:reveal"));
        } catch {
          // ignore
        }
        exitTl = gsap.timeline({ onComplete: finish });
        exitTl.to(root, {
          opacity: 0,
          duration: 0.4,
          ease: "power2.out",
        });
        return;
      }

      leftLayer.style.willChange = "transform";
      rightLayer.style.willChange = "transform";

      const seam = seamPxRef.current;
      const hudFadeTargets = root.querySelectorAll<HTMLElement>("[data-pl-hud-fade]");

      exitTl = gsap.timeline({
        onComplete: finish,
      });

      // 1. 0.00 to 0.30 s: HUD counter fades out
      exitTl.to(
        hudFadeTargets,
        {
          opacity: 0,
          duration: 0.3,
          ease: "power2.out",
        },
        0,
      );

      // 2. 0.15 s: dispatch aeris:reveal so hero intro begins as the gate opens
      exitTl.call(
        () => {
          if (disposed) return;
          markPreloaderReveal();
          try {
            window.dispatchEvent(new Event("aeris:reveal"));
          } catch {
            // ignore
          }
        },
        undefined,
        0.15,
      );

      // 3. 0.25 to 1.35 s: left and right gate doors split apart cleanly
      exitTl.to(
        leftLayer,
        {
          x: -(seam + 40),
          duration: 1.1,
          ease: "power4.inOut",
        },
        0.25,
      );
      exitTl.to(
        rightLayer,
        {
          x: window.innerWidth - seam + 40,
          duration: 1.1,
          ease: "power4.inOut",
        },
        0.25,
      );
    };

    // Intro choreography: letters rise one by one out of padded masks on both layers
    if (!reducedMotion) {
      introTl = gsap.timeline();

      for (let i = 0; i < BRAND_LETTERS.length; i += 1) {
        const pair = [leftCharRefs.current[i], rightCharRefs.current[i]].filter(
          (el): el is HTMLSpanElement => el !== null,
        );
        if (pair.length > 0) {
          introTl.fromTo(
            pair,
            { yPercent: 110 },
            {
              yPercent: 0,
              duration: 1.1,
              ease: "power4.out",
            },
            i * 0.08,
          );
        }
      }

      const subtitles = [leftSubtitleRef.current, rightSubtitleRef.current].filter(
        (el): el is HTMLParagraphElement => el !== null,
      );
      if (subtitles.length > 0) {
        introTl.fromTo(
          subtitles,
          { opacity: 0 },
          { opacity: 1, duration: 0.7, ease: "power2.out" },
          0.35,
        );
      }
    }

    // Hard failsafe at MAX_TIME (10 s)
    maxTimer = window.setTimeout(() => {
      if (!disposed && !exitStarted) {
        console.warn(`[preloader] MAX_TIME (${MAX_TIME}ms) reached, forcing exit.`);
        abortController.abort();
        displayed = 100;
        startExit();
      }
    }, MAX_TIME);

    // Parallel real preload coordinator
    void runAllPreloadTasks({
      signal: abortController.signal,
      onProgress: (p) => {
        targetWeighted = Math.max(targetWeighted, p);
      },
    }).then(() => {
      tasksSettled = true;
      targetWeighted = 1;
    });

    // Smooth monotonic rAF ticker pacing MIN_TIME + frame-stability gate
    const tick = () => {
      if (disposed || exitStarted) return;

      const elapsed = performance.now() - mountTime;
      const minFraction = Math.min(1, elapsed / MIN_TIME);

      let goalPct = Math.min(99, targetWeighted * 100, minFraction * 99 + 12);
      if (tasksSettled && elapsed >= MIN_TIME) {
        if (!gateStarted) {
          gateStarted = true;
          setPhase("gate");
          void runFrameStabilityGate({
            medianMaxMs: GATE_MEDIAN_MS,
            spikeMaxMs: GATE_SPIKE_MS,
            maxWaitMs: GATE_MAX_WAIT_MS,
          }).then(() => {
            if (disposed || exitStarted) return;
            gateCleared = true;
          });
        }
        goalPct = gateCleared ? 100 : 99;
      }

      const next = displayed + (goalPct - displayed) * 0.12;
      displayed = Math.max(displayed, Math.min(100, next));
      if (gateCleared && 100 - displayed < 0.35) {
        displayed = 100;
      }

      const rounded = Math.min(100, Math.floor(displayed + 0.001));
      setPercent(rounded);

      if (gateCleared && displayed >= 100) {
        exitDelayTimer = window.setTimeout(startExit, HOLD_AT_100_MS);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      abortController.abort();
      window.cancelAnimationFrame(rafId);
      window.cancelAnimationFrame(bootRemoveRaf1);
      window.cancelAnimationFrame(bootRemoveRaf2);
      window.clearTimeout(maxTimer);
      window.clearTimeout(exitDelayTimer);
      ro.disconnect();
      window.removeEventListener("resize", onWindowResize);
      introTl?.kill();
      exitTl?.kill();
      restoreScroll();
    };
    // Mount lifecycle runs once; StrictMode cleans up and restarts cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // After preloader unmounts (phase === "done"), verify scroll lock is released and wake hero engine once
  useEffect(() => {
    if (phase !== "done") return;
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
    const rafId = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event("scroll"));
      window.dispatchEvent(new Event("resize"));
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [phase]);

  if (phase === "done") return null;

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label="Loading AERIS"
      style={
        {
          zIndex: 9999,
          backgroundColor: phase === "exiting" ? "transparent" : BG_COLOR,
          "--seam": "50vw",
        } as CSSProperties
      }
      className={`pl fixed inset-0 overflow-hidden select-none ${
        phase === "exiting" ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      {/* Left gate door (1px overlap across --seam for invisible join) */}
      <div
        ref={leftLayerRef}
        style={{
          backgroundColor: BG_COLOR,
          clipPath: "inset(0 calc(100% - var(--seam) - 1px) 0 0)",
        }}
        className="pl-layer pl-left fixed inset-0 flex items-center justify-center"
      >
        <GateWordmark charRefs={leftCharRefs} subtitleRef={leftSubtitleRef} />
      </div>

      {/* Right gate door (1px overlap across --seam for invisible join) */}
      <div
        ref={rightLayerRef}
        aria-hidden="true"
        style={{
          backgroundColor: BG_COLOR,
          clipPath: "inset(0 0 0 calc(var(--seam) - 1px))",
        }}
        className="pl-layer pl-right fixed inset-0 flex items-center justify-center"
      >
        <GateWordmark
          isDuplicate
          charRefs={rightCharRefs}
          subtitleRef={rightSubtitleRef}
        />
      </div>

      {/* HUD layer containing only the counter directly below the subtitle */}
      <div
        style={{ zIndex: 2 }}
        className="pl-hud pointer-events-none fixed inset-0 flex items-center justify-center"
      >
        <div className="relative flex flex-col items-center justify-center">
          <div aria-hidden="true" className="invisible pointer-events-none">
            <GateWordmark isHiddenMirror />
          </div>
          <div
            data-pl-hud-fade
            style={{ paddingTop: "28px" }}
            className="absolute top-full left-1/2 -translate-x-1/2 text-center"
          >
            <span
              style={{ color: IVORY }}
              className="block text-[13px] font-medium tracking-[0.2em] tabular-nums"
            >
              {String(percent).padStart(3, "0")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
