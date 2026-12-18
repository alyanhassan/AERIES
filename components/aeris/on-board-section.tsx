import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ONBOARD_IMAGES } from "@/lib/images";

gsap.registerPlugin(ScrollTrigger);

interface OnBoardImageMeta {
  src: string;
  alt: string;
  fallback: string;
}

interface Chapter {
  num: string;
  id: string;
  title: string;
  body: string;
  specs: string[];
  caption: string;
  gradeStyle: string;
  image: OnBoardImageMeta;
}

const CHAPTERS: Chapter[] = [
  {
    num: "01",
    id: "cabin",
    title: "The *Cabin*",
    body: "Proportioned like an architectural study rather than a passenger row. Hand-stitched club seats swivel, recline flat, and leave generous aisle clearance from galley to tail.",
    specs: ["Cabin height 1.88 m", "Flat-floor aisle 0.74 m", "Pressurized to 1,250 m"],
    caption: "MORNING ASCENT · 38,000 FT",
    gradeStyle:
      "radial-gradient(circle at 25% 25%, rgba(188,212,230,0.22) 0%, rgba(11,19,32,0.08) 65%)",
    image: ONBOARD_IMAGES.cabin,
  },
  {
    num: "02",
    id: "table",
    title: "The *Table*",
    body: "Nothing pre-packaged, nothing wheeled down an aisle. Stoneware, brushed brass, and dishes prepared the morning of departure are set quietly on solid walnut when you ask.",
    specs: ["Galley convection + espresso", "Provisioned 3 hrs prior", "Dedicated flight attendant"],
    caption: "GALLEY SERVICE · 41,000 FT",
    gradeStyle:
      "radial-gradient(circle at 30% 25%, rgba(232,113,74,0.22) 0%, rgba(11,19,32,0.12) 68%)",
    image: ONBOARD_IMAGES.table,
  },
  {
    num: "03",
    id: "quiet",
    title: "The *Quiet*",
    body: "Acoustic fuselage insulation and triple-pane glazing soften engine tone to forty-seven decibels. Sleep straight through continents or take calls with studio clarity.",
    specs: ["Cabin sound 47 dB", "Ka-band dual satellite", "Full-flat berthing for 6"],
    caption: "EVENING CRUISE · 43,000 FT",
    gradeStyle:
      "radial-gradient(circle at 25% 25%, rgba(18,44,82,0.38) 0%, rgba(11,19,32,0.24) 72%)",
    image: ONBOARD_IMAGES.quiet,
  },
];

const TAU_SECONDS = 0.09;
const SNAP_EPSILON = 0.001;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function renderChapterHeadline(text: string) {
  const tokens = text.split(" ");
  return tokens.map((raw, i) => {
    const match = raw.match(/^\*([^*]+)\*([.,!?;:]*)$/);
    const isLast = i === tokens.length - 1;
    if (match) {
      return (
        <span
          key={i}
          className={`inline-block font-serif-accent text-[1.08em] ${isLast ? "" : "mr-[0.26em]"}`}
        >
          {match[1] + (match[2] || "")}
        </span>
      );
    }
    return (
      <span key={i} className={`inline-block ${isLast ? "" : "mr-[0.26em]"}`}>
        {raw}
      </span>
    );
  });
}

type ImgStage = "primary" | "fallback" | "gradient";

function OnBoardPhotoLayer({
  image,
  label,
  zIndex,
  layerRef,
  onSettled,
}: {
  image: OnBoardImageMeta;
  label: string;
  zIndex: number;
  layerRef: (el: HTMLDivElement | null) => void;
  onSettled: () => void;
}) {
  const [stage, setStage] = useState<ImgStage>("primary");

  return (
    <div
      ref={layerRef}
      style={{
        zIndex,
        willChange: "clip-path, transform",
      }}
      className="absolute inset-0"
    >
      {stage === "gradient" ? (
        <div
          aria-label={label}
          className="h-full w-full flex items-center justify-center"
          style={{
            background: "linear-gradient(155deg, #0B1320 0%, #162338 58%, #C9A96A 100%)",
          }}
        >
          <span className="font-serif-accent text-3xl text-ivory/45">{label}</span>
        </div>
      ) : (
        <img
          src={stage === "primary" ? image.src : image.fallback}
          alt={image.alt}
          width={1600}
          height={1200}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={onSettled}
          onError={() => {
            if (stage === "primary") {
              setStage("fallback");
            } else {
              setStage("gradient");
              onSettled();
            }
          }}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}

function WindowDetailInset({
  insetRef,
  onSettled,
}: {
  insetRef: (el: HTMLDivElement | null) => void;
  onSettled: () => void;
}) {
  const [stage, setStage] = useState<ImgStage>("primary");

  return (
    <div
      ref={insetRef}
      data-active="true"
      className="absolute bottom-4 right-4 sm:bottom-5 sm:right-5 z-20 w-[28%] max-w-[160px] aspect-[4/3] overflow-hidden rounded-xl border border-gold/45 bg-night shadow-[0_14px_34px_rgba(11,19,32,0.6)] opacity-80 transition-opacity duration-[350ms] ease-out data-[active=true]:opacity-100"
    >
      {stage === "gradient" ? (
        <div
          aria-label={ONBOARD_IMAGES.window.alt}
          className="h-full w-full"
          style={{
            background: "linear-gradient(155deg, #0B1320 0%, #1D2D44 60%, #C9A96A 100%)",
          }}
        />
      ) : (
        <img
          src={stage === "primary" ? ONBOARD_IMAGES.window.src : ONBOARD_IMAGES.window.fallback}
          alt={ONBOARD_IMAGES.window.alt}
          width={640}
          height={480}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={onSettled}
          onError={() => {
            if (stage === "primary") {
              setStage("fallback");
            } else {
              setStage("gradient");
              onSettled();
            }
          }}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}

export function OnBoardSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);
  const chapterNumRefs = useRef<(HTMLDivElement | null)[]>([]);
  const headlineLineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const gradeWashRefs = useRef<(HTMLDivElement | null)[]>([]);
  const captionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const windowInsetRef = useRef<HTMLDivElement | null>(null);

  const activeIndexRef = useRef<number>(-1);
  const measureTriggerRef = useRef<() => void>(() => {});

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const handleMediaSettled = useCallback(() => {
    measureTriggerRef.current();
  }, []);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const N = CHAPTERS.length;
    let disposed = false;
    let chapterHeight = 0;
    let viewportHalf = window.innerHeight / 2;
    let targetP = 0;
    let currentP = 0;
    let rafId = 0;
    let lastTime = 0;

    const measure = () => {
      viewportHalf = window.innerHeight / 2;
      const firstChapter = chapterRefs.current[0];
      if (firstChapter) {
        const h = firstChapter.getBoundingClientRect().height;
        if (h > 0) chapterHeight = h;
      }
    };

    // Reads rects ONCE per frame inside the rAF loop
    const computeTargetP = (): number => {
      const firstChapter = chapterRefs.current[0];
      if (!firstChapter) return 0;
      const firstRect = firstChapter.getBoundingClientRect();
      const h = chapterHeight > 0 ? chapterHeight : firstRect.height || window.innerHeight;
      const raw = (viewportHalf - (firstRect.top + h / 2)) / h;
      return clamp(raw, 0, N - 1);
    };

    const applyVisuals = (p: number) => {
      const isReduced = reducedMotionRef.current;
      const nextActive = clamp(Math.round(p), 0, N - 1);

      // Only touch data-active DOM attributes when activeIndex changes
      if (nextActive !== activeIndexRef.current) {
        activeIndexRef.current = nextActive;

        for (let i = 0; i < N; i += 1) {
          const isAct = i === nextActive ? "true" : "false";

          const captionEl = captionRefs.current[i];
          if (captionEl) captionEl.setAttribute("data-active", isAct);

          const dotEl = dotRefs.current[i];
          if (dotEl) {
            dotEl.setAttribute("data-active", isAct);
            if (i === nextActive) {
              dotEl.setAttribute("aria-current", "step");
            } else {
              dotEl.removeAttribute("aria-current");
            }
          }

          const numEl = chapterNumRefs.current[i];
          if (numEl) numEl.setAttribute("data-active", isAct);

          const washEl = gradeWashRefs.current[i];
          if (washEl) washEl.setAttribute("data-active", isAct);
        }

        if (windowInsetRef.current) {
          windowInsetRef.current.setAttribute("data-active", nextActive !== 2 ? "true" : "false");
        }
      }

      // Pure functions of P for photos
      for (let i = 0; i < N; i += 1) {
        const layer = layerRefs.current[i];
        if (!layer) continue;

        if (isReduced) {
          layer.style.clipPath = "none";
          layer.style.transform = "none";
          layer.style.transition = "opacity 250ms ease-out";
          layer.style.opacity = i === nextActive ? "1" : "0";
          layer.style.pointerEvents = i === nextActive ? "auto" : "none";
        } else {
          layer.style.transition = "";
          layer.style.opacity = "1";
          layer.style.pointerEvents = "auto";

          if (i === 0) {
            layer.style.clipPath = "none";
          } else {
            const reveal = smoothstep(clamp((p - (i - 0.7)) / 0.4, 0, 1));
            layer.style.clipPath = `inset(${((1 - reveal) * 100).toFixed(4)}% 0 0 0)`;
          }

          const scale = 1 + 0.06 * clamp(p - (i - 1), 0, 1);
          layer.style.transform = `scale3d(${scale.toFixed(5)}, ${scale.toFixed(5)}, 1)`;
        }
      }

      // Pure functions of P for chapter text blocks and masked headline lines
      for (let i = 0; i < N; i += 1) {
        const article = chapterRefs.current[i];
        const headlineLine = headlineLineRefs.current[i];
        const e = smoothstep(clamp(1 - Math.abs(p - i) / 0.55, 0, 1));

        if (article) {
          article.style.opacity = e.toFixed(4);
          article.style.visibility = e < 0.02 ? "hidden" : "visible";
          article.style.transform = isReduced
            ? "translate3d(0, 0, 0)"
            : `translate3d(0, ${((i - p) * 36).toFixed(3)}px, 0)`;
        }

        if (headlineLine) {
          headlineLine.style.transform = isReduced
            ? "translate3d(0, 0, 0)"
            : `translate3d(0, ${((1 - e) * 105).toFixed(3)}%, 0)`;
        }
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed) return;

      const dt =
        lastTime === 0 ? 1 / 60 : Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      targetP = computeTargetP();
      const diff = targetP - currentP;

      if (reducedMotionRef.current || Math.abs(diff) <= SNAP_EPSILON) {
        currentP = targetP;
      } else {
        const alpha = 1 - Math.exp(-dt / TAU_SECONDS);
        currentP += diff * alpha;
        if (Math.abs(targetP - currentP) <= SNAP_EPSILON) {
          currentP = targetP;
        }
      }

      applyVisuals(currentP);

      if (Math.abs(targetP - currentP) > SNAP_EPSILON) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        lastTime = 0;
      }
    };

    const requestFrame = () => {
      if (disposed || rafId !== 0) return;
      rafId = window.requestAnimationFrame(tick);
    };

    measureTriggerRef.current = () => {
      if (disposed) return;
      measure();
      requestFrame();
    };

    // Initial measurement and immediate sync (handles reload mid-section cleanly)
    measure();
    targetP = computeTargetP();
    currentP = targetP;
    applyVisuals(currentP);

    // Non-pinned ScrollTrigger: onUpdate only requests a frame
    const st = ScrollTrigger.create({
      trigger: sectionEl,
      start: "top bottom",
      end: "bottom top",
      onUpdate: () => requestFrame(),
      onRefresh: () => {
        measure();
        requestFrame();
      },
    });

    // Re-measure on resize via ResizeObserver + passive viewport resize
    const ro = new ResizeObserver(() => {
      if (disposed) return;
      measure();
      requestFrame();
    });
    if (chapterRefs.current[0]) ro.observe(chapterRefs.current[0]);
    ro.observe(sectionEl);

    const onWindowResize = () => {
      if (disposed) return;
      measure();
      requestFrame();
    };
    window.addEventListener("resize", onWindowResize, { passive: true });

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        if (disposed) return;
        measure();
        targetP = computeTargetP();
        currentP = targetP;
        applyVisuals(currentP);
      });
    }

    return () => {
      disposed = true;
      measureTriggerRef.current = () => {};
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      st.kill();
      ro.disconnect();
      window.removeEventListener("resize", onWindowResize);
    };
  }, [reducedMotion]);

  const scrollToChapter = (idx: number) => {
    const target = chapterRefs.current[idx];
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const targetTop = window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2;
    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: reducedMotionRef.current ? "auto" : "smooth",
    });
  };

  return (
    <section
      id="on-board"
      ref={sectionRef}
      aria-label="On board cabin tour"
      style={{
        position: "relative",
        background: "var(--night)",
        isolation: "isolate",
        overflow: "clip",
      }}
      className="text-ivory py-12 min-[900px]:py-24"
    >
      <div className="mx-auto max-w-[1320px] px-6 md:px-10">
        <div className="grid grid-cols-1 min-[900px]:grid-cols-12 min-[900px]:gap-12 lg:gap-16 items-start">
          {/* Left sticky column: progress rail + photo frame (mobile sticky top 72px 42vh; desktop sticky top 96px calc(100vh-128px)) */}
          <div className="sticky top-[72px] h-[42vh] z-[2] bg-night pt-2 pb-4 min-[900px]:col-span-6 min-[900px]:top-[96px] min-[900px]:h-[calc(100vh-128px)] min-[900px]:py-0 flex items-center gap-4 lg:gap-6">
            {/* Vertical progress rail with 3 clickable dots */}
            <nav
              aria-label="Cabin tour chapters"
              className="flex flex-col items-center gap-3.5 shrink-0"
            >
              {CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.id}
                  ref={(el) => {
                    dotRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => scrollToChapter(idx)}
                  aria-label={`Jump to ${ch.title.replace(/\*/g, "")}`}
                  aria-current={idx === 0 ? "step" : undefined}
                  data-active={idx === 0 ? "true" : "false"}
                  title={ch.title.replace(/\*/g, "")}
                  className="h-2.5 w-2.5 rounded-full cursor-pointer border border-ivory/40 bg-transparent opacity-65 transition-[background-color,border-color,transform,opacity] duration-[350ms] ease-out hover:border-gold data-[active=true]:bg-gold data-[active=true]:border-gold data-[active=true]:scale-125 data-[active=true]:opacity-100 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-4"
                />
              ))}
            </nav>

            {/* Photo Frame */}
            <div className="relative h-full w-full overflow-hidden rounded-[24px] border border-gold/20 bg-night shadow-[0_28px_70px_-28px_rgba(0,0,0,0.7)]">
              {CHAPTERS.map((ch, idx) => (
                <OnBoardPhotoLayer
                  key={ch.id}
                  image={ch.image}
                  label={ch.title.replace(/\*/g, "")}
                  zIndex={idx + 1}
                  layerRef={(el) => {
                    layerRefs.current[idx] = el;
                  }}
                  onSettled={handleMediaSettled}
                />
              ))}

              {/* Subtle per-chapter colour grade washes */}
              {CHAPTERS.map((ch, idx) => (
                <div
                  key={`${ch.id}-wash`}
                  ref={(el) => {
                    gradeWashRefs.current[idx] = el;
                  }}
                  data-active={idx === 0 ? "true" : "false"}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-[350ms] ease-out data-[active=true]:opacity-100"
                  style={{ background: ch.gradeStyle }}
                />
              ))}

              {/* Subtle bottom vignette for caption legibility */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(11,19,32,0.06) 0%, rgba(11,19,32,0.12) 55%, rgba(11,19,32,0.68) 100%)",
                }}
              />

              {/* Stacked caption chips bottom-left: only active one is opaque */}
              <div className="pointer-events-none absolute bottom-4 left-4 sm:bottom-5 sm:left-5 z-20 grid">
                {CHAPTERS.map((ch, idx) => (
                  <div
                    key={`${ch.id}-caption`}
                    ref={(el) => {
                      captionRefs.current[idx] = el;
                    }}
                    data-active={idx === 0 ? "true" : "false"}
                    className="col-start-1 row-start-1 inline-flex w-max items-center rounded-full border border-gold/30 bg-night/90 px-3.5 py-1.5 text-[10px] font-medium tracking-[0.18em] uppercase text-ivory/90 opacity-0 transition-opacity duration-[350ms] ease-out data-[active=true]:opacity-100"
                  >
                    {ch.caption}
                  </div>
                ))}
              </div>

              {/* Window detail inset corner */}
              <WindowDetailInset
                insetRef={(el) => {
                  windowInsetRef.current = el;
                }}
                onSettled={handleMediaSettled}
              />
            </div>
          </div>

          {/* Right scrolling chapters column */}
          <div className="min-[900px]:col-span-6">
            {CHAPTERS.map((ch, idx) => (
              <article
                key={ch.id}
                data-chapter-index={idx}
                ref={(el) => {
                  chapterRefs.current[idx] = el;
                }}
                className="min-h-[70vh] min-[900px]:min-h-screen flex flex-col justify-end pb-8 min-[900px]:justify-center min-[900px]:py-0 max-w-[500px]"
              >
                <div
                  ref={(el) => {
                    chapterNumRefs.current[idx] = el;
                  }}
                  data-active={idx === 0 ? "true" : "false"}
                  className="text-[11px] font-medium tracking-[0.22em] uppercase text-gold mb-4 opacity-50 transition-opacity duration-[350ms] ease-out data-[active=true]:opacity-100"
                >
                  {ch.num} / 0{CHAPTERS.length}
                </div>

                <h3
                  aria-label={ch.title.replace(/\*/g, "")}
                  className="text-4xl lg:text-5xl font-normal tracking-[-0.03em] leading-[1.15] text-ivory"
                >
                  <span
                    aria-hidden="true"
                    className="block overflow-hidden py-[0.22em] -my-[0.22em]"
                  >
                    <span
                      ref={(el) => {
                        headlineLineRefs.current[idx] = el;
                      }}
                      className="block"
                    >
                      {renderChapterHeadline(ch.title)}
                    </span>
                  </span>
                </h3>

                <p className="mt-6 text-base lg:text-lg leading-[1.68] text-ivory/80">
                  {ch.body}
                </p>

                <ul className="mt-8 space-y-2 border-t border-ivory/15 pt-5 text-xs tracking-[0.06em] text-mist/85 tabular-nums">
                  {ch.specs.map((spec) => (
                    <li key={spec} className="flex items-center gap-2.5">
                      <span className="h-1 w-1 rounded-full bg-gold" aria-hidden="true" />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>

        {/* Bottom credit line */}
        <div className="mt-6 text-right">
          <p className="text-[11px] tracking-[0.06em] text-mist/50">
            Photography via Unsplash
          </p>
        </div>
      </div>
    </section>
  );
}
