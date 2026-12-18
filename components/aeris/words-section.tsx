import { useEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Plane } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

interface CabinWord {
  id: string;
  quote: string;
  name: string;
  role: string;
  route: string;
  statValue: string;
  statLabel: string;
  variant: "ivory" | "night";
}

const TESTIMONIALS: CabinWord[] = [
  {
    id: "t1",
    quote:
      "Twelve minutes from stepping out of my car in Clifton to climbing past the coastline. The return leg waited two hours without a single phone call.",
    name: "Zainab Raza",
    role: "Managing Partner, Indus Ventures",
    route: "KHI → DXB",
    statValue: "4 hrs",
    statLabel: "Door-to-door saved",
    variant: "ivory",
  },
  {
    id: "t2",
    quote:
      "Ten minutes after messaging dispatch for an unscheduled Zurich return, three audited tails were waiting in my inbox with firm figures.",
    name: "Henri Delacroix",
    role: "Principal, Alpine Capital",
    route: "GVA → LHR",
    statValue: "10 min",
    statLabel: "Dispatch turnaround",
    variant: "night",
  },
  {
    id: "t3",
    quote:
      "Our youngest slept straight through from Velana to the Bosphorus. No airport transfers, no terminal lights, just quiet altitude.",
    name: "Tariq Mansoor",
    role: "Founder, Meridian Maritime",
    route: "MLE → IST",
    statValue: "47 dB",
    statLabel: "Measured cabin calm",
    variant: "ivory",
  },
  {
    id: "t4",
    quote:
      "When board negotiations ran past midnight in Geneva, the crew adjusted slots and catering overnight before we even left the table.",
    name: "Nadia Qureshi",
    role: "Director, Crescent Holdings",
    route: "DXB → GVA",
    statValue: "15 min",
    statLabel: "Pre-flight arrival",
    variant: "night",
  },
  {
    id: "t5",
    quote:
      "Landing at Farnborough instead of Heathrow turned a two-day London trip into a calm afternoon meeting and dinner back home.",
    name: "Kamran Siddiqui",
    role: "Chairman, Siddiqui Textiles",
    route: "KHI → FAB",
    statValue: "1,480+",
    statLabel: "Private fields reachable",
    variant: "ivory",
  },
];

export function WordsFromCabinSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const wrapperRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Update active card counter via IntersectionObserver
  useEffect(() => {
    const targets = wrapperRefs.current.filter((el): el is HTMLDivElement => el !== null);
    if (!targets.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idxStr = entry.target.getAttribute("data-card-index");
          const idx = idxStr ? Number(idxStr) : 0;
          if (!Number.isNaN(idx)) {
            setActiveIdx(idx);
          }
        });
      },
      {
        rootMargin: "-38% 0px -38% 0px",
        threshold: 0,
      },
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Scrub-only stacking depth (no pin) + word-by-word reveal
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let disposed = false;
    const mm = gsap.matchMedia();

    const setupTriggers = () => {
      if (disposed) return;

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const wrappers = wrapperRefs.current.filter((el): el is HTMLDivElement => el !== null);
        const cards = cardRefs.current.filter((el): el is HTMLElement => el !== null);
        const isDesktop = window.innerWidth >= 768;

        cards.forEach((card, i) => {
          const words = card.querySelectorAll<HTMLElement>("[data-deck-word]");
          if (i === 0) {
            gsap.set(words, { opacity: 1, y: 0 });
          } else {
            gsap.fromTo(
              words,
              { opacity: 0.12, y: 8 },
              {
                opacity: 1,
                y: 0,
                stagger: 0.02,
                duration: 0.55,
                ease: "power2.out",
                scrollTrigger: {
                  trigger: wrappers[i],
                  start: "top 82%",
                  once: true,
                },
              },
            );
          }

          // Scale & fade each card (except the last) as the next card covers it
          const nextWrapper = wrappers[i + 1];
          if (nextWrapper) {
            const baseTop = isDesktop ? 110 : 84;
            const stepOffset = isDesktop ? 18 : 14;

            gsap.fromTo(
              card,
              { scale: 1, opacity: 1 },
              {
                scale: 0.94,
                opacity: 0.6,
                ease: "none",
                scrollTrigger: {
                  trigger: wrappers[i],
                  start: () => `top top+=${baseTop}`,
                  endTrigger: nextWrapper,
                  end: () => `top top+=${baseTop + (i + 1) * stepOffset}`,
                  scrub: true,
                  invalidateOnRefresh: true,
                },
              },
            );
          }
        });
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        const cards = cardRefs.current.filter((el): el is HTMLElement => el !== null);
        cards.forEach((card) => {
          gsap.set(card, { scale: 1, opacity: 1 });
          const words = card.querySelectorAll<HTMLElement>("[data-deck-word]");
          gsap.set(words, { opacity: 1, y: 0 });
        });
      });
    };

    setupTriggers();

    return () => {
      disposed = true;
      mm.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Words from the cabin"
      style={{
        position: "relative",
        isolation: "isolate",
        background: "var(--ivory)",
        padding: "96px 0",
      }}
      className="text-night"
    >
      <div className="mx-auto w-full max-w-[1320px] px-6 md:px-10">
        {/* Heading */}
        <div className="mb-6 md:mb-8">
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-night/55">
            Words from the cabin
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl md:text-5xl font-normal tracking-[-0.03em] leading-[1.06] text-night">
            Passenger <span className="font-serif-accent text-[1.1em]">notes.</span>
          </h2>
        </div>

        {/* Pure CSS Sticky Card Stack + Sticky Top-Right Counter */}
        <div className="relative">
          <div
            aria-live="polite"
            className={`${
              reducedMotion
                ? "mb-6 justify-end"
                : "sticky top-[74px] md:top-[80px] z-30 mb-3 justify-end pointer-events-none"
            } flex`}
          >
            <div className="inline-flex items-center gap-2 bg-ivory/95 px-2 py-0.5 text-xs sm:text-sm font-semibold tracking-[0.12em] tabular-nums text-night">
              <span className="relative h-6 w-7 overflow-hidden inline-block">
                <span
                  style={{ transform: `translateY(-${activeIdx * 24}px)` }}
                  className="flex flex-col transition-transform duration-500 ease-out"
                >
                  {TESTIMONIALS.map((t, idx) => (
                    <span key={t.id} className="h-6 leading-6 block text-right">
                      0{idx + 1}
                    </span>
                  ))}
                </span>
              </span>
              <span className="text-night/40">/</span>
              <span className="text-night/60">0{TESTIMONIALS.length}</span>
            </div>
          </div>
          {TESTIMONIALS.map((item, idx) => {
            const isNight = item.variant === "night";
            const isLast = idx === TESTIMONIALS.length - 1;

            return (
              <div
                key={item.id}
                data-card-index={idx}
                ref={(el) => {
                  wrapperRefs.current[idx] = el;
                }}
                style={{ "--i": idx } as CSSProperties}
                className={
                  reducedMotion
                    ? isLast
                      ? ""
                      : "mb-6"
                    : `sticky top-[calc(84px_+_var(--i)_*_14px)] md:top-[calc(110px_+_var(--i)_*_18px)] h-[62vh] min-h-[360px] md:h-[70vh] md:min-h-[420px] ${
                        isLast ? "mb-0" : "mb-[18vh] md:mb-[24vh]"
                      }`
                }
              >
                <article
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  className={`h-full w-full overflow-hidden rounded-2xl border p-8 sm:p-10 md:p-12 flex flex-col justify-between shadow-[0_24px_60px_-24px_rgba(11,19,32,0.28)] will-change-transform origin-top ${
                    isNight
                      ? "bg-night text-ivory border-gold/30"
                      : "bg-ivory text-night border-night/20"
                  }`}
                >
                  <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-12 md:gap-10 items-start min-h-0">
                    <div className="md:col-span-8">
                      <div
                        aria-hidden="true"
                        className="font-serif-accent text-4xl sm:text-5xl md:text-6xl leading-none text-gold select-none mb-2"
                      >
                        “
                      </div>
                      <blockquote className="text-base sm:text-xl md:text-[26px] font-normal leading-[1.38] tracking-[-0.015em]">
                        {item.quote.split(" ").map((word, wi) => (
                          <span
                            key={wi}
                            data-deck-word
                            className="inline-block mr-[0.26em] will-change-transform"
                          >
                            {word}
                          </span>
                        ))}
                      </blockquote>
                    </div>

                    {/* Right Stat */}
                    <div
                      className={`md:col-span-4 md:border-l md:pl-8 flex md:flex-col justify-between md:justify-start gap-2 ${
                        isNight ? "md:border-ivory/15" : "md:border-night/15"
                      }`}
                    >
                      <div className="text-2xl sm:text-4xl md:text-5xl font-normal tracking-[-0.03em] tabular-nums text-gold">
                        {item.statValue}
                      </div>
                      <div
                        className={`text-[11px] sm:text-xs uppercase tracking-[0.14em] self-center md:self-start ${
                          isNight ? "text-mist/80" : "text-night/60"
                        }`}
                      >
                        {item.statLabel}
                      </div>
                    </div>
                  </div>

                  {/* Bottom row: Name/Role + Route Chip with dashed line */}
                  <div
                    className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 border-t pt-4 sm:pt-5 shrink-0 ${
                      isNight ? "border-ivory/15" : "border-night/15"
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold">{item.name}</div>
                      <div
                        className={`text-xs ${
                          isNight ? "text-ivory/65" : "text-night/65"
                        }`}
                      >
                        {item.role}
                      </div>
                    </div>

                    <div
                      className={`inline-flex items-center gap-3 rounded-full border px-4 py-1.5 text-xs font-medium tracking-[0.1em] tabular-nums w-fit ${
                        isNight
                          ? "border-gold/35 bg-ivory/5 text-ivory"
                          : "border-night/20 bg-night/5 text-night"
                      }`}
                    >
                      <span>{item.route.split(" → ")[0]}</span>
                      <span className="flex items-center gap-1">
                        <span className="w-5 border-t border-dashed border-coral" />
                        <Plane className="h-3 w-3 text-coral" aria-hidden="true" />
                        <span className="w-5 border-t border-dashed border-coral" />
                      </span>
                      <span>{item.route.split(" → ")[1]}</span>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
