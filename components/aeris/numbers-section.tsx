import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const COUNTERS = [
  {
    id: "types",
    target: 40,
    suffix: "+",
    label: "aircraft types",
    detail: "From nimble Alpine light jets to ultra-long-range flagships.",
  },
  {
    id: "airports",
    target: 4500,
    suffix: "",
    label: "airports",
    detail: "Private terminals and regional airfields commercial airlines skip.",
  },
  {
    id: "ops",
    target: 24,
    suffix: "/7",
    label: "operations",
    detail: "Flight coordinators on watch in Karachi, Dubai and Geneva.",
  },
];

export function NumbersSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const contrailRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const nums = section.querySelectorAll<HTMLElement>("[data-counter]");

      nums.forEach((el) => {
        const target = Number(el.dataset.target || 0);
        const suffix = el.dataset.suffix || "";
        const state = { val: 0 };

        gsap.to(state, {
          val: target,
          duration: 1.6,
          ease: "power2.out",
          scrollTrigger: {
            trigger: section,
            start: "top 72%",
            once: true,
          },
          onUpdate: () => {
            const rounded = Math.round(state.val);
            el.textContent = `${rounded.toLocaleString()}${suffix}`;
          },
        });
      });

      if (contrailRef.current) {
        const len = contrailRef.current.getTotalLength();
        gsap.set(contrailRef.current, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(contrailRef.current, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top 85%",
            end: "bottom 20%",
            scrub: 0.6,
          },
        });
      }
    });

    mm.add("(prefers-reduced-motion: reduce)", () => {
      const nums = section.querySelectorAll<HTMLElement>("[data-counter]");
      nums.forEach((el) => {
        const target = Number(el.dataset.target || 0);
        const suffix = el.dataset.suffix || "";
        el.textContent = `${target.toLocaleString()}${suffix}`;
      });
      if (contrailRef.current) {
        contrailRef.current.style.strokeDashoffset = "0";
      }
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="AERIS operational scale"
      className="relative bg-night text-ivory py-24 sm:py-32 md:py-36 overflow-hidden"
    >
      {/* Faint animated mist contrail crossing background */}
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <path
          ref={contrailRef}
          d="M -40 340 C 320 290, 680 180, 1480 65"
          fill="none"
          stroke="#BCD4E6"
          strokeOpacity="0.18"
          strokeWidth="2"
        />
      </svg>

      <div className="relative z-10 mx-auto max-w-[1320px] px-6 md:px-10">
        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-gold mb-12">
          By the numbers
        </p>

        <div className="grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-10 border-t border-ivory/15 pt-12">
          {COUNTERS.map((c) => (
            <div key={c.id} className="space-y-3">
              <div
                data-counter
                data-target={c.target}
                data-suffix={c.suffix}
                className="text-6xl sm:text-7xl lg:text-8xl font-normal tracking-[-0.04em] tabular-nums text-ivory"
              >
                {c.target.toLocaleString()}
                {c.suffix}
              </div>
              <div className="text-lg font-medium tracking-[-0.01em] text-gold">
                {c.label}
              </div>
              <p className="max-w-[30ch] text-sm leading-relaxed text-ivory/70">
                {c.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
