import { useEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Plane } from "lucide-react";
import { RevealText } from "@/components/motion/reveal-text";
import { Magnetic } from "@/components/motion/magnetic";
import { JetFlight } from "@/components/three/JetFlight";

gsap.registerPlugin(ScrollTrigger);

interface CityClock {
  label: string;
  timeZone: string;
}

const CLOCKS: CityClock[] = [
  { label: "Karachi", timeZone: "Asia/Karachi" },
  { label: "Dubai", timeZone: "Asia/Dubai" },
  { label: "London", timeZone: "Europe/London" },
];

const SITEMAP = [
  { label: "Journey", href: "#journey" },
  { label: "Fleet", href: "#fleet" },
  { label: "Destinations", href: "#destinations" },
  { label: "Quote", href: "#quote" },
  { label: "FAQ", href: "#faq" },
];

const FOOTER_PHOTO_PRIMARY =
  "https://images.unsplash.com/photo-1474302770737-173ee21bab63?auto=format&fit=crop&w=2200&q=80";
const FOOTER_PHOTO_PRIMARY_BLUR =
  "https://images.unsplash.com/photo-1474302770737-173ee21bab63?auto=format&fit=crop&w=60&q=40";
const FOOTER_PHOTO_FALLBACK =
  "https://images.unsplash.com/photo-1783098269685-49990ec0f9c9?auto=format&fit=crop&w=2200&q=80";
const FOOTER_PHOTO_FALLBACK_BLUR =
  "https://images.unsplash.com/photo-1783098269685-49990ec0f9c9?auto=format&fit=crop&w=60&q=40";

function LiveClocks() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!now) return null;

  return (
    <div
      style={{ scrollMarginTop: "120px" }}
      className="grid w-full md:w-auto grid-cols-3 gap-3 sm:gap-8 md:gap-10"
    >
      {CLOCKS.map((city) => {
        const formatted = new Intl.DateTimeFormat("en-GB", {
          timeZone: city.timeZone,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(now);

        return (
          <div key={city.label} className="flex flex-col gap-1.5 min-w-0">
            <div className="text-[10px] font-medium leading-[1.4] tracking-[0.2em] uppercase text-mist/75">
              {city.label}
            </div>
            <div className="text-base sm:text-xl font-medium leading-[1.3] tabular-nums tracking-[0.04em] text-ivory">
              {formatted}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RollLink({ label, href }: { label: string; href: string }) {
  return (
    <a
      href={href}
      className="group relative inline-block h-6 overflow-hidden text-xs font-medium tracking-[0.08em] uppercase text-ivory/80 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-4"
    >
      <span className="block leading-6 transition-transform duration-300 ease-out group-hover:-translate-y-full">
        {label}
      </span>
      <span
        aria-hidden="true"
        className="block leading-6 text-gold transition-transform duration-300 ease-out group-hover:-translate-y-full"
      >
        {label}
      </span>
    </a>
  );
}

export function FinalCtaAndFooter() {
  const ctaRef = useRef<HTMLElement>(null);
  const bgGlowRef = useRef<HTMLDivElement>(null);
  const sunRef = useRef<HTMLDivElement>(null);
  const cloudBackRef = useRef<SVGSVGElement>(null);
  const cloudFrontRef = useRef<SVGSVGElement>(null);
  const jetProgressRef = useRef(0);
  const [ctaInView, setCtaInView] = useState(false);

  const footerRef = useRef<HTMLElement>(null);
  const photoBlockRef = useRef<HTMLDivElement>(null);
  const photoDriftRef = useRef<HTMLDivElement>(null);
  const photoCursorRef = useRef<HTMLDivElement>(null);
  const wordmarkRevealRef = useRef<HTMLDivElement>(null);
  const wordmarkCursorRef = useRef<HTMLDivElement>(null);
  const destMarqueeRef = useRef<HTMLDivElement>(null);
  const topBtnPlaneRef = useRef<HTMLSpanElement>(null);

  const [photoStage, setPhotoStage] = useState<"primary" | "fallback" | "gradient">("primary");
  const [sweepActive, setSweepActive] = useState(false);
  const [footerInView, setFooterInView] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [canStickFooter, setCanStickFooter] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReducedMotion(mq.matches);
    const onVisibility = () => setTabHidden(document.hidden);
    mq.addEventListener("change", onChange);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      mq.removeEventListener("change", onChange);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Pause 3D Canvas frameloop when Horizon CTA is off-screen
  useEffect(() => {
    const cta = ctaRef.current;
    if (!cta) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setCtaInView(entry.isIntersecting);
      },
      { rootMargin: "150px 0px", threshold: 0 },
    );
    io.observe(cta);
    return () => io.disconnect();
  }, []);

  // Pause footer marquee and glass shimmer when footer is off-screen
  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setFooterInView(entry.isIntersecting);
      },
      { rootMargin: "120px 0px", threshold: 0 },
    );
    io.observe(footer);
    return () => io.disconnect();
  }, []);

  // Keep curtain reveal active when footer fits in viewport; avoid trapping clocks above viewport on shorter screens
  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    const checkFit = () => {
      setCanStickFooter(footer.offsetHeight <= window.innerHeight - 72);
    };
    checkFit();
    const ro = new ResizeObserver(checkFit);
    ro.observe(footer);
    window.addEventListener("resize", checkFit, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", checkFit);
    };
  }, []);

  // Fallback check if primary footer photo fails (primary URL is already preloaded in lib/preload.ts)
  useEffect(() => {
    let active = true;

    const preload = (src: string, onOk: () => void, onFail: () => void) => {
      const img = new Image();
      img.referrerPolicy = "no-referrer";
      img.onload = () => {
        if (active) onOk();
      };
      img.onerror = () => {
        if (active) onFail();
      };
      img.src = src;
    };

    const preloadBlur = (src: string) => {
      const img = new Image();
      img.referrerPolicy = "no-referrer";
      img.src = src;
    };

    preload(
      FOOTER_PHOTO_PRIMARY,
      () => {},
      () => {
        setPhotoStage("fallback");
        preloadBlur(FOOTER_PHOTO_FALLBACK_BLUR);
        preload(
          FOOTER_PHOTO_FALLBACK,
          () => {},
          () => {
            setPhotoStage("gradient");
          },
        );
      },
    );

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const cta = ctaRef.current;
    const footer = footerRef.current;
    if (!cta || !footer) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // Horizon glow & rising sun scrubbed by scroll
      if (bgGlowRef.current) {
        gsap.fromTo(
          bgGlowRef.current,
          { opacity: 0.15 },
          {
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: cta,
              start: "top 80%",
              end: "bottom top",
              scrub: 0.6,
            },
          },
        );
      }

      if (sunRef.current) {
        gsap.fromTo(
          sunRef.current,
          { yPercent: 60 },
          {
            yPercent: -12,
            ease: "none",
            scrollTrigger: {
              trigger: cta,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.7,
            },
          },
        );
      }

      if (cloudBackRef.current) {
        gsap.fromTo(
          cloudBackRef.current,
          { xPercent: -4, y: 20 },
          {
            xPercent: 4,
            y: -25,
            ease: "none",
            scrollTrigger: { trigger: cta, start: "top bottom", end: "bottom top", scrub: 0.8 },
          },
        );
      }

      if (cloudFrontRef.current) {
        gsap.fromTo(
          cloudFrontRef.current,
          { xPercent: 5, y: 35 },
          {
            xPercent: -5,
            y: -40,
            ease: "none",
            scrollTrigger: { trigger: cta, start: "top bottom", end: "bottom top", scrub: 0.5 },
          },
        );
      }

      // Scrub 3D jet progress along the horizon flight path
      ScrollTrigger.create({
        trigger: cta,
        start: "top 80%",
        end: "bottom 30%",
        scrub: 0.65,
        onUpdate: (self) => {
          jetProgressRef.current = self.progress;
        },
      });

      // Slow photo drift on scroll (scale 1.0 -> 1.08 + subtle pan)
      if (photoBlockRef.current && photoDriftRef.current) {
        gsap.fromTo(
          photoDriftRef.current,
          { scale: 1, xPercent: -1.5, yPercent: -1.5 },
          {
            scale: 1.08,
            xPercent: 1.5,
            yPercent: 1.5,
            ease: "none",
            scrollTrigger: {
              trigger: photoBlockRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          },
        );
      }

      // Glass wordmark clip-path reveal from bottom once footer enters viewport
      if (photoBlockRef.current && wordmarkRevealRef.current) {
        gsap.fromTo(
          wordmarkRevealRef.current,
          { clipPath: "inset(100% 0% 0% 0%)", y: 24 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            y: 0,
            duration: 1.1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: photoBlockRef.current,
              start: "top 85%",
              once: true,
            },
            onComplete: () => {
              if (wordmarkRevealRef.current) {
                gsap.set(wordmarkRevealRef.current, { clearProps: "clipPath" });
              }
              setSweepActive(true);
            },
          },
        );
      }

      // Destination marquee in footer (paused off-screen or hidden)
      if (destMarqueeRef.current) {
        let marqueeInView = false;
        const marqueeTween = gsap.to(destMarqueeRef.current, {
          xPercent: -50,
          duration: 28,
          repeat: -1,
          ease: "none",
          paused: true,
        });
        const syncMarquee = () => {
          if (marqueeInView && !document.hidden) marqueeTween.play();
          else marqueeTween.pause();
        };
        const marqueeIo = new IntersectionObserver(
          ([entry]) => {
            marqueeInView = entry.isIntersecting;
            syncMarquee();
          },
          { rootMargin: "120px 0px", threshold: 0 },
        );
        marqueeIo.observe(destMarqueeRef.current);
        document.addEventListener("visibilitychange", syncMarquee);
        return () => {
          marqueeIo.disconnect();
          document.removeEventListener("visibilitychange", syncMarquee);
        };
      }
    });

    mm.add("(prefers-reduced-motion: reduce)", () => {
      if (wordmarkRevealRef.current) {
        gsap.set(wordmarkRevealRef.current, { clipPath: "none", y: 0 });
      }
      if (photoDriftRef.current) {
        gsap.set(photoDriftRef.current, { scale: 1, xPercent: 0, yPercent: 0 });
      }
    });

    return () => mm.revert();
  }, []);

  // Desktop pointer parallax depth (wordmark opposite max 14px, photo with cursor max 8px)
  useEffect(() => {
    const block = photoBlockRef.current;
    const wordmarkEl = wordmarkCursorRef.current;
    const photoEl = photoCursorRef.current;
    if (!block || !wordmarkEl || !photoEl || reducedMotion) return;

    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (!isFinePointer) return;

    const wordX = gsap.quickTo(wordmarkEl, "x", { duration: 0.55, ease: "power3.out" });
    const wordY = gsap.quickTo(wordmarkEl, "y", { duration: 0.55, ease: "power3.out" });
    const photoX = gsap.quickTo(photoEl, "x", { duration: 0.7, ease: "power3.out" });
    const photoY = gsap.quickTo(photoEl, "y", { duration: 0.7, ease: "power3.out" });

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = block.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      wordX(-nx * 14);
      wordY(-ny * 14);
      photoX(nx * 8);
      photoY(ny * 8);
    };

    const onPointerLeave = () => {
      wordX(0);
      wordY(0);
      photoX(0);
      photoY(0);
    };

    block.addEventListener("pointermove", onPointerMove);
    block.addEventListener("pointerleave", onPointerLeave);
    return () => {
      block.removeEventListener("pointermove", onPointerMove);
      block.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [reducedMotion]);

  const handleBackToTop = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && topBtnPlaneRef.current) {
      gsap.fromTo(
        topBtnPlaneRef.current,
        { y: 0, opacity: 1 },
        {
          y: -26,
          opacity: 0,
          duration: 0.45,
          ease: "power2.in",
          onComplete: () => {
            gsap.set(topBtnPlaneRef.current, { y: 0, opacity: 1 });
          },
        },
      );
    }
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <div className="relative bg-night text-ivory">
      {/* J) FINAL CTA — "Horizon" curtain sitting above footer */}
      <section
        ref={ctaRef}
        aria-label="Horizon call to action"
        className="relative z-20 min-h-screen flex flex-col items-center justify-center overflow-hidden bg-night shadow-[0_32px_80px_rgba(0,0,0,0.65)]"
      >
        {/* Scroll-scrubbed gradient sky: night -> deep blue -> coral/gold horizon */}
        <div
          ref={bgGlowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #0B1320 0%, #102038 52%, rgba(232,113,74,0.34) 84%, rgba(201,169,106,0.42) 100%)",
          }}
        />

        {/* Soft rising sun disc */}
        <div
          ref={sunRef}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 left-1/2 -translate-x-1/2 h-[340px] w-[340px] sm:h-[460px] sm:w-[460px] rounded-full blur-2xl will-change-transform"
          style={{
            background:
              "radial-gradient(circle, rgba(201,169,106,0.55) 0%, rgba(232,113,74,0.35) 48%, rgba(11,19,32,0) 72%)",
          }}
        />

        {/* Parallax cloud layer (back) */}
        <svg
          ref={cloudBackRef}
          viewBox="0 0 1440 240"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-12 inset-x-0 w-full h-36 opacity-25 will-change-transform"
          aria-hidden="true"
        >
          <path
            d="M 0 180 Q 220 110, 460 165 T 940 155 T 1440 175 L 1440 240 L 0 240 Z"
            fill="#BCD4E6"
          />
        </svg>

        {/* Parallax cloud layer (front) */}
        <svg
          ref={cloudFrontRef}
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-28 opacity-20 will-change-transform"
          aria-hidden="true"
        >
          <path
            d="M 0 160 Q 310 95, 640 145 T 1240 135 T 1440 160 L 1440 220 L 0 220 Z"
            fill="#F4EFE6"
          />
        </svg>

        {/* 3D Private Jet flying across the horizon */}
        <JetFlight progressRef={jetProgressRef} inView={ctaInView} />

        {/* Centered CTA copy */}
        <div className="relative z-10 mx-auto max-w-[1100px] px-6 md:px-10 text-center">
          <p className="text-[11px] font-medium tracking-[0.24em] uppercase text-gold mb-6">
            AERIS Horizon
          </p>

          <RevealText
            as="h2"
            mode="chars"
            text="Where to *next?*"
            className="text-5xl sm:text-7xl md:text-8xl lg:text-[112px] font-normal tracking-[-0.035em] leading-[0.98] text-ivory"
          />

          <div className="mt-12 flex justify-center">
            <Magnetic>
              <a
                href="#quote"
                data-cursor="View"
                className="group inline-flex items-center gap-3 rounded-full bg-gold px-8 py-4 text-xs font-semibold tracking-[0.08em] uppercase text-night hover:bg-ivory transition-colors focus-visible:outline-2 focus-visible:outline-ivory focus-visible:outline-offset-4"
              >
                <span>Request a flight</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5"
                  aria-hidden="true"
                />
              </a>
            </Magnetic>
          </div>
        </div>
      </section>

      {/* K) CURTAIN REVEAL FOOTER — sticky behind Section J when viewport permits */}
      <footer
        ref={footerRef}
        aria-label="Site footer"
        className={`${
          canStickFooter ? "sticky bottom-0" : "relative"
        } z-10 bg-night text-ivory pt-24 md:pt-28 pb-8 border-t border-ivory/10`}
      >
        <div className="mx-auto max-w-[1320px] px-6 md:px-10 space-y-6 md:space-y-8">
          {/* Top bar: Live Clocks + Back to top */}
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <LiveClocks />

            <Magnetic strength={8}>
              <button
                type="button"
                onClick={handleBackToTop}
                aria-label="Back to top"
                className="group flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-gold/45 text-gold hover:bg-gold hover:text-night transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-gold"
              >
                <span ref={topBtnPlaneRef} className="inline-flex">
                  <Plane className="h-4 w-4 -rotate-90" aria-hidden="true" />
                </span>
              </button>
            </Magnetic>
          </div>

          {/* Slow destination marquee */}
          <div
            aria-hidden="true"
            className="overflow-hidden border-y border-ivory/10 py-3"
          >
            <div ref={destMarqueeRef} className="flex w-max whitespace-nowrap will-change-transform">
              {[0, 1].map((dup) => (
                <span
                  key={dup}
                  className="text-xs leading-[1.4] tracking-[0.22em] uppercase text-mist/70 pr-6"
                >
                  Karachi · Dubai · London · Geneva · Istanbul · Maldives · Zurich · Lahore · Islamabad ·{" "}
                </span>
              ))}
            </div>
          </div>

          {/* Minimal Sitemap & Address */}
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium text-ivory">Fly on your own terms.</p>
              <p className="text-xs text-ivory/60">
                Hangar 7, Jinnah International Airport, Karachi
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3">
              {SITEMAP.map((link) => (
                <RollLink key={link.href} label={link.label} href={link.href} />
              ))}
            </nav>
          </div>
        </div>

        {/* Full-footer-width Photo + Frosted Glass AERIS Wordmark & Reflection */}
        <div
          ref={photoBlockRef}
          style={{
            minHeight: "clamp(420px, 70vh, 760px)",
            overflow: "clip",
            position: "relative",
            isolation: "isolate",
          }}
          className="mt-6 md:mt-8 w-full select-none"
        >
          {/* Photo background layer (aligned inset-0 box, scroll drift + cursor parallax) */}
          <div
            ref={photoCursorRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 will-change-transform"
          >
            <div
              ref={photoDriftRef}
              className="h-full w-full will-change-transform"
              style={
                photoStage === "gradient"
                  ? {
                      background:
                        "linear-gradient(155deg, #0B1320 0%, #162338 52%, rgba(201,169,106,0.55) 100%)",
                    }
                  : {
                      backgroundImage: `url("${
                        photoStage === "primary" ? FOOTER_PHOTO_PRIMARY : FOOTER_PHOTO_FALLBACK
                      }")`,
                      backgroundSize: "cover",
                      backgroundPosition: "center 54%",
                    }
              }
            />
          </div>

          {/* Seamless top/bottom --night blend + subtle side vignette & warm golden grade */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "linear-gradient(180deg, #0B1320 0%, rgba(11,19,32,0) 22%, rgba(11,19,32,0) 68%, rgba(11,19,32,0.85) 100%), radial-gradient(ellipse at 50% 52%, rgba(201,169,106,0.08) 0%, rgba(11,19,32,0.48) 100%)",
            }}
          />

          {/* Glass Wordmark + Mirror Reflection */}
          <div
            ref={wordmarkCursorRef}
            className="pointer-events-none absolute inset-0 will-change-transform"
          >
            <div ref={wordmarkRevealRef} className="absolute inset-0 will-change-transform">
              {/* Main Frosted Glass AERIS */}
              <div
                data-text="AERIS"
                data-sweep={
                  sweepActive && footerInView && !tabHidden && !reducedMotion ? "active" : "idle"
                }
                aria-hidden="true"
                className="aeris-glass-word"
                style={
                  {
                    backgroundImage:
                      photoStage === "gradient"
                        ? "linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.14) 45%, rgba(255,255,255,0.08) 60%, rgba(255,255,255,0.32) 100%), linear-gradient(155deg, rgba(11,19,32,0.85) 0%, rgba(201,169,106,0.55) 100%), linear-gradient(rgba(255,255,255,0.10), rgba(255,255,255,0.10))"
                        : `linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.14) 45%, rgba(255,255,255,0.08) 60%, rgba(255,255,255,0.32) 100%), url("${
                            photoStage === "primary"
                              ? FOOTER_PHOTO_PRIMARY_BLUR
                              : FOOTER_PHOTO_FALLBACK_BLUR
                          }"), linear-gradient(rgba(255,255,255,0.10), rgba(255,255,255,0.10))`,
                    backgroundSize: "100% 100%, cover, 100% 100%",
                    backgroundPosition: "center, center 54%, center",
                  } as CSSProperties
                }
              >
                AERIS
              </div>

              {/* Mirror reflection right under baseline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 flex justify-center aeris-glass-reflection"
                style={{
                  top: "calc(50% + 0.34em)",
                  maskImage: "linear-gradient(to bottom, rgba(0,0,0,0.9), transparent 70%)",
                  WebkitMaskImage:
                    "linear-gradient(to bottom, rgba(0,0,0,0.9), transparent 70%)",
                }}
              >
                <span
                  style={{ transform: "scaleY(-1)", opacity: 0.28 }}
                  className="block md:blur-[1.5px]"
                >
                  AERIS
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom credit line */}
        <div className="mx-auto max-w-[1320px] px-6 md:px-10">
          <div className="border-t border-ivory/10 pt-5 text-center">
            <span className="group relative inline-block text-xs text-ivory/65 cursor-default">
              Made by Alyan Hassan
              <span
                aria-hidden="true"
                className="block h-px w-full bg-gold scale-x-0 origin-left transition-transform duration-300 group-hover:scale-x-100"
              />
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
