import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DoorOpen, MapPin, MessageSquare, Plane, type LucideIcon } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

interface JourneyStop {
  id: string;
  stageLabel: string;
  headline: [string, string];
  caption: string;
  icon: LucideIcon;
  pillRotation: string;
  desktopPos: { top: string; align: "left" | "right" };
  progressAt: number;
}

const STOPS: JourneyStop[] = [
  {
    id: "request",
    stageLabel: "Request",
    headline: ["REQUEST A", "FLIGHT"],
    caption: "Tell us where and when. A reply within ten minutes.",
    icon: MessageSquare,
    pillRotation: "-rotate-2",
    desktopPos: { top: "10%", align: "left" },
    progressAt: 0.14,
  },
  {
    id: "match",
    stageLabel: "Match",
    headline: ["CHOOSE YOUR", "JET"],
    caption: "Light, midsize or heavy. Matched to your route.",
    icon: Plane,
    pillRotation: "rotate-2",
    desktopPos: { top: "35%", align: "right" },
    progressAt: 0.39,
  },
  {
    id: "board",
    stageLabel: "Board",
    headline: ["BOARD AT", "YOUR PACE"],
    caption: "Arrive 15 minutes before wheels up. No security lines.",
    icon: DoorOpen,
    pillRotation: "-rotate-1",
    desktopPos: { top: "61%", align: "left" },
    progressAt: 0.65,
  },
  {
    id: "land",
    stageLabel: "Land",
    headline: ["LAND CLOSE", "TO HOME"],
    caption: "Smaller airports, closer to where you are going.",
    icon: MapPin,
    pillRotation: "rotate-2",
    desktopPos: { top: "85%", align: "right" },
    progressAt: 0.89,
  },
];

// Desktop winding path in 1200x1800 viewBox: sweeps smoothly left, right, left, right
const DESKTOP_PATH =
  "M 600 40 C 380 120, 170 210, 240 360 C 310 510, 940 490, 960 680 C 980 870, 230 920, 240 1130 C 250 1340, 960 1360, 920 1560 C 895 1685, 670 1730, 560 1760";

// Mobile simpler single-curve vertical S-shape in 360x1100 viewBox
const MOBILE_PATH =
  "M 180 30 C 300 180, 300 360, 180 540 C 60 720, 60 900, 180 1060";

const CONTRAIL_COUNT = 16;

function AirplaneSvg() {
  return (
    <g>
      {/* Stylized top-down aircraft pointing along +X axis (nose at +28, tail at -24) */}
      {/* Main wings */}
      <path
        d="M 4 -2 L -8 -28 L -14 -28 L -6 -2 Z"
        fill="#F4EFE6"
        stroke="#0B1320"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M 4 2 L -8 28 L -14 28 L -6 2 Z"
        fill="#F4EFE6"
        stroke="#0B1320"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Coral wing stripes */}
      <path d="M -3 -16 L -10 -16" stroke="#E8714A" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M -3 16 L -10 16" stroke="#E8714A" strokeWidth="2.4" strokeLinecap="round" />
      {/* Tailplane */}
      <path
        d="M -16 -1 L -23 -11 L -26 -11 L -21 -1 Z"
        fill="#F4EFE6"
        stroke="#0B1320"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M -16 1 L -23 11 L -26 11 L -21 1 Z"
        fill="#F4EFE6"
        stroke="#0B1320"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Fuselage */}
      <path
        d="M 28 0 C 28 -4, 18 -5.5, 4 -5.5 L -16 -4 C -22 -3, -25 -1.5, -26 0 C -25 1.5, -22 3, -16 4 L 4 5.5 C 18 5.5, 28 4, 28 0 Z"
        fill="#F4EFE6"
        stroke="#0B1320"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Coral fuselage accent stripe */}
      <line x1="-18" y1="0" x2="14" y2="0" stroke="#E8714A" strokeWidth="1.6" strokeLinecap="round" />
      {/* Mist cockpit windshield */}
      <path d="M 19 -2.3 L 23 0 L 19 2.3 C 17.5 1.2, 17.5 -1.2, 19 -2.3 Z" fill="#BCD4E6" />
      {/* Mist cabin windows */}
      <circle cx="11" cy="-3.3" r="0.9" fill="#BCD4E6" />
      <circle cx="6" cy="-3.5" r="0.9" fill="#BCD4E6" />
      <circle cx="1" cy="-3.5" r="0.9" fill="#BCD4E6" />
      <circle cx="11" cy="3.3" r="0.9" fill="#BCD4E6" />
      <circle cx="6" cy="3.5" r="0.9" fill="#BCD4E6" />
      <circle cx="1" cy="3.5" r="0.9" fill="#BCD4E6" />
    </g>
  );
}

export function JourneySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const desktopWrapRef = useRef<HTMLDivElement>(null);
  const mobileWrapRef = useRef<HTMLDivElement>(null);

  const desktopPathRef = useRef<SVGPathElement>(null);
  const desktopPlaneRef = useRef<SVGGElement>(null);
  const desktopDotsRef = useRef<(SVGCircleElement | null)[]>([]);

  const mobilePathRef = useRef<SVGPathElement>(null);
  const mobilePlaneRef = useRef<SVGGElement>(null);
  const mobileDotsRef = useRef<(SVGCircleElement | null)[]>([]);

  const [inView, setInView] = useState(false);
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const positionPlaneAndContrail = (
      path: SVGPathElement | null,
      plane: SVGGElement | null,
      dots: (SVGCircleElement | null)[],
      progress: number,
    ) => {
      if (!path || !plane) return;
      const total = path.getTotalLength();
      const clamped = Math.max(0, Math.min(1, progress));
      const dist = clamped * total;
      const pt = path.getPointAtLength(dist);
      const ahead = path.getPointAtLength(Math.min(total, dist + 3));
      const behind = path.getPointAtLength(Math.max(0, dist - 3));
      const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
      plane.setAttribute("transform", `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${angle.toFixed(1)})`);

      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i];
        if (!dot) continue;
        const lag = (i + 1) * 14;
        const dDist = dist - lag;
        if (dDist <= 0 || clamped <= 0.01) {
          dot.setAttribute("opacity", "0");
        } else {
          const dPt = path.getPointAtLength(dDist);
          const fade = Math.max(0, 1 - (i + 1) / (dots.length + 1));
          dot.setAttribute("cx", dPt.x.toFixed(1));
          dot.setAttribute("cy", dPt.y.toFixed(1));
          dot.setAttribute("opacity", (fade * 0.72).toFixed(2));
        }
      }
    };

    const mm = gsap.matchMedia();

    // Desktop & tablet winding path (>= 768px)
    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      const wrap = desktopWrapRef.current;
      const path = desktopPathRef.current;
      const plane = desktopPlaneRef.current;
      if (!wrap || !path || !plane) return;

      const total = path.getTotalLength();
      gsap.set(path, { strokeDasharray: total, strokeDashoffset: total });

      const stopEls = [...wrap.querySelectorAll<HTMLElement>("[data-journey-stop]")];
      const revealed = stopEls.map(() => false);

      stopEls.forEach((stopEl) => {
        const words = stopEl.querySelectorAll<HTMLElement>("[data-stop-word]");
        const caption = stopEl.querySelector<HTMLElement>("[data-stop-caption]");
        gsap.set(words, { opacity: 0, y: 18, filter: "blur(6px)" });
        if (caption) gsap.set(caption, { opacity: 0, y: 14 });
      });

      positionPlaneAndContrail(path, plane, desktopDotsRef.current, 0);

      ScrollTrigger.create({
        trigger: wrap,
        start: "top 68%",
        end: "bottom 75%",
        scrub: 0.45,
        onToggle: (self) => setInView(self.isActive),
        onUpdate: (self) => {
          const p = self.progress;
          path.style.strokeDashoffset = `${(total * (1 - p)).toFixed(1)}`;
          positionPlaneAndContrail(path, plane, desktopDotsRef.current, p);

          let currentIdx = 0;
          STOPS.forEach((stop, i) => {
            if (p >= stop.progressAt - 0.08) currentIdx = i;
            if (p >= stop.progressAt - 0.09 && !revealed[i]) {
              revealed[i] = true;
              const stopEl = stopEls[i];
              if (!stopEl) return;
              const words = stopEl.querySelectorAll<HTMLElement>("[data-stop-word]");
              const caption = stopEl.querySelector<HTMLElement>("[data-stop-caption]");
              gsap.to(words, {
                opacity: 1,
                y: 0,
                filter: "blur(0px)",
                duration: 0.7,
                stagger: 0.07,
                ease: "power3.out",
              });
              if (caption) {
                gsap.to(caption, {
                  opacity: 1,
                  y: 0,
                  duration: 0.65,
                  delay: 0.14,
                  ease: "power3.out",
                });
              }
            }
          });
          setActiveStage(currentIdx);
        },
      });
    });

    // Mobile vertical S-curve (< 768px)
    mm.add("(max-width: 767px) and (prefers-reduced-motion: no-preference)", () => {
      const wrap = mobileWrapRef.current;
      const path = mobilePathRef.current;
      const plane = mobilePlaneRef.current;
      if (!wrap || !path || !plane) return;

      const total = path.getTotalLength();
      gsap.set(path, { strokeDasharray: total, strokeDashoffset: total });

      const stopEls = [...wrap.querySelectorAll<HTMLElement>("[data-journey-stop-m]")];
      const revealed = stopEls.map(() => false);

      stopEls.forEach((stopEl) => {
        const words = stopEl.querySelectorAll<HTMLElement>("[data-stop-word]");
        const caption = stopEl.querySelector<HTMLElement>("[data-stop-caption]");
        gsap.set(words, { opacity: 0, y: 14 });
        if (caption) gsap.set(caption, { opacity: 0, y: 10 });
      });

      positionPlaneAndContrail(path, plane, mobileDotsRef.current, 0);

      ScrollTrigger.create({
        trigger: wrap,
        start: "top 72%",
        end: "bottom 75%",
        scrub: 0.4,
        onToggle: (self) => setInView(self.isActive),
        onUpdate: (self) => {
          const p = self.progress;
          path.style.strokeDashoffset = `${(total * (1 - p)).toFixed(1)}`;
          positionPlaneAndContrail(path, plane, mobileDotsRef.current, p);

          let currentIdx = 0;
          STOPS.forEach((stop, i) => {
            if (p >= stop.progressAt - 0.1) currentIdx = i;
            if (p >= stop.progressAt - 0.1 && !revealed[i]) {
              revealed[i] = true;
              const stopEl = stopEls[i];
              if (!stopEl) return;
              const words = stopEl.querySelectorAll<HTMLElement>("[data-stop-word]");
              const caption = stopEl.querySelector<HTMLElement>("[data-stop-caption]");
              gsap.to(words, {
                opacity: 1,
                y: 0,
                duration: 0.6,
                stagger: 0.06,
                ease: "power3.out",
              });
              if (caption) {
                gsap.to(caption, {
                  opacity: 1,
                  y: 0,
                  duration: 0.55,
                  delay: 0.12,
                  ease: "power3.out",
                });
              }
            }
          });
          setActiveStage(currentIdx);
        },
      });
    });

    // Reduced motion: fully drawn path, plane at the end, all stops crisp and visible
    mm.add("(prefers-reduced-motion: reduce)", () => {
      if (desktopPathRef.current && desktopPlaneRef.current) {
        const len = desktopPathRef.current.getTotalLength();
        desktopPathRef.current.style.strokeDasharray = `${len}`;
        desktopPathRef.current.style.strokeDashoffset = "0";
        positionPlaneAndContrail(desktopPathRef.current, desktopPlaneRef.current, desktopDotsRef.current, 1);
      }
      if (mobilePathRef.current && mobilePlaneRef.current) {
        const len = mobilePathRef.current.getTotalLength();
        mobilePathRef.current.style.strokeDasharray = `${len}`;
        mobilePathRef.current.style.strokeDashoffset = "0";
        positionPlaneAndContrail(mobilePathRef.current, mobilePlaneRef.current, mobileDotsRef.current, 1);
      }
      const allWords = section.querySelectorAll<HTMLElement>("[data-stop-word]");
      const allCaptions = section.querySelectorAll<HTMLElement>("[data-stop-caption]");
      gsap.set(allWords, { opacity: 1, y: 0, filter: "none" });
      gsap.set(allCaptions, { opacity: 1, y: 0 });
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      id="journey"
      ref={sectionRef}
      aria-label="The four moves of an AERIS charter"
      className="relative bg-night text-ivory py-24 md:py-32"
    >
      <div className="mx-auto max-w-[1320px] px-6 md:px-10">
        <div className="max-w-xl">
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-gold">
            The Journey
          </p>
          <h2 className="mt-4 text-3xl sm:text-4xl md:text-5xl font-normal tracking-[-0.03em] leading-[1.06] text-ivory text-balance">
            Four moves from request to{" "}
            <span className="font-serif-accent text-[1.1em] text-ivory">touchdown.</span>
          </h2>
        </div>

        {/* Desktop & Tablet Winding Path */}
        <div ref={desktopWrapRef} className="relative mt-16 hidden md:block h-[1800px]">
          <svg
            viewBox="0 0 1200 1800"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            {/* Subtle guide track */}
            <path
              d={DESKTOP_PATH}
              fill="none"
              stroke="#BCD4E6"
              strokeOpacity="0.12"
              strokeWidth="2"
              strokeDasharray="6 10"
            />
            {/* Main scroll-drawn gold path */}
            <path
              ref={desktopPathRef}
              d={DESKTOP_PATH}
              fill="none"
              stroke="#C9A96A"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* Mist contrail dots */}
            {Array.from({ length: CONTRAIL_COUNT }).map((_, i) => (
              <circle
                key={i}
                ref={(el) => {
                  desktopDotsRef.current[i] = el;
                }}
                r={Math.max(1.2, 3.2 - i * 0.14)}
                fill="#BCD4E6"
                opacity="0"
              />
            ))}
            {/* Traveling plane */}
            <g ref={desktopPlaneRef}>
              <AirplaneSvg />
            </g>
          </svg>

          {/* Four stops placed cleanly along the bends */}
          {STOPS.map((stop, idx) => {
            const IconComp = stop.icon;
            const isLeft = stop.desktopPos.align === "left";
            return (
              <div
                key={stop.id}
                data-journey-stop
                style={{ top: stop.desktopPos.top }}
                className={`absolute w-[44%] max-w-[460px] ${
                  isLeft ? "left-[52%]" : "right-[52%] text-right"
                }`}
              >
                <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-mist/70 mb-3">
                  0{idx + 1} · {stop.stageLabel}
                </div>

                <h3
                  className={`font-condensed text-5xl lg:text-6xl font-bold uppercase tracking-[-0.01em] leading-[0.94] text-gold flex flex-col ${
                    isLeft ? "items-start" : "items-end"
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    {isLeft ? null : (
                      <IconComp
                        className="h-7 w-7 text-coral stroke-[1.5] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span data-stop-word className="inline-block">
                      {stop.headline[0]}
                    </span>
                    {isLeft ? (
                      <IconComp
                        className="h-7 w-7 text-coral stroke-[1.5] shrink-0"
                        aria-hidden="true"
                      />
                    ) : null}
                  </span>
                  <span data-stop-word className="inline-block">
                    {stop.headline[1]}
                  </span>
                </h3>

                <div
                  data-stop-caption
                  className={`mt-5 inline-block border border-ivory/35 rounded-full px-5 py-2.5 text-sm text-ivory/90 bg-night/90 ${stop.pillRotation}`}
                >
                  {stop.caption}
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile Vertical S-Curve Path */}
        <div ref={mobileWrapRef} className="relative mt-12 md:hidden min-h-[1060px] py-8">
          <svg
            viewBox="0 0 360 1100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
            aria-hidden="true"
          >
            <path
              d={MOBILE_PATH}
              fill="none"
              stroke="#BCD4E6"
              strokeOpacity="0.14"
              strokeWidth="2"
              strokeDasharray="5 8"
            />
            <path
              ref={mobilePathRef}
              d={MOBILE_PATH}
              fill="none"
              stroke="#C9A96A"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {Array.from({ length: CONTRAIL_COUNT }).map((_, i) => (
              <circle
                key={i}
                ref={(el) => {
                  mobileDotsRef.current[i] = el;
                }}
                r={Math.max(1.1, 2.8 - i * 0.12)}
                fill="#BCD4E6"
                opacity="0"
              />
            ))}
            <g ref={mobilePlaneRef}>
              <AirplaneSvg />
            </g>
          </svg>

          <div className="relative z-10 flex flex-col gap-20 pt-8">
            {STOPS.map((stop, idx) => {
              const IconComp = stop.icon;
              return (
                <div
                  key={stop.id}
                  data-journey-stop-m
                  className="rounded-2xl border border-ivory/10 bg-night/95 p-5"
                >
                  <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-mist/75 mb-2">
                    0{idx + 1} · {stop.stageLabel}
                  </div>
                  <h3 className="font-condensed text-4xl font-bold uppercase tracking-[-0.01em] leading-[0.95] text-gold">
                    <span className="inline-flex items-center gap-2.5">
                      <span data-stop-word className="inline-block">
                        {stop.headline[0]}
                      </span>
                      <IconComp
                        className="h-6 w-6 text-coral stroke-[1.5] shrink-0"
                        aria-hidden="true"
                      />
                    </span>{" "}
                    <span data-stop-word className="block">
                      {stop.headline[1]}
                    </span>
                  </h3>
                  <div
                    data-stop-caption
                    className="mt-4 inline-block border border-ivory/35 rounded-full px-4 py-2 text-xs leading-relaxed text-ivory/90"
                  >
                    {stop.caption}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Fixed bottom progress pill visible only while Journey section is in view */}
      <div
        aria-hidden={!inView}
        className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 transition-all duration-300 ${
          inView
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-4 pointer-events-none"
        }`}
      >
        <div className="flex items-center gap-3 rounded-full border border-gold/40 bg-night/95 px-4 py-2 text-xs text-ivory shadow-lg">
          {STOPS.map((stop, idx) => {
            const active = idx === activeStage;
            return (
              <div key={stop.id} className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <span
                  className={`h-2 w-2 rounded-full transition-colors ${
                    active ? "bg-gold" : "bg-ivory/25"
                  }`}
                />
                <span className={active ? "text-gold font-medium" : "text-ivory/60"}>
                  {stop.stageLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
