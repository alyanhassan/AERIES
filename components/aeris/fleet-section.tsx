import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import { FLEET_IMAGES } from "@/lib/images";

gsap.registerPlugin(ScrollTrigger);

export type AircraftCategory = "Light Jet" | "Midsize" | "Super-Midsize" | "Heavy";

interface FleetImageMeta {
  src: string;
  alt: string;
  fallback: string;
}

interface FleetSpec {
  id: string;
  category: AircraftCategory;
  models: string;
  seats: string;
  range: string;
  speed: string;
  note: string;
  image: FleetImageMeta;
}

const FLEET: FleetSpec[] = [
  {
    id: "light",
    category: "Light Jet",
    models: "Cessna Citation CJ3+ · Phenom 300",
    seats: "6–7 seats",
    range: "2,010 nm",
    speed: "453 kts",
    note: "Built for short runways and regional hops without sacrificing cabin calm.",
    image: FLEET_IMAGES.light,
  },
  {
    id: "midsize",
    category: "Midsize",
    models: "Citation Latitude · Learjet 75",
    seats: "8 seats",
    range: "2,700 nm",
    speed: "446 kts",
    note: "Flat-floor standing room with generous baggage hold for four-hour crossings.",
    image: FLEET_IMAGES.midsize,
  },
  {
    id: "super-midsize",
    category: "Super-Midsize",
    models: "Praetor 600 · Challenger 3500",
    seats: "9–10 seats",
    range: "4,018 nm",
    speed: "470 kts",
    note: "Cross-continental range, whisper-quiet acoustics and a full forward galley.",
    image: FLEET_IMAGES.superMidsize,
  },
  {
    id: "heavy",
    category: "Heavy",
    models: "Gulfstream G650 · Global 7500",
    seats: "12–14 seats",
    range: "7,700 nm",
    speed: "516 kts",
    note: "Four separate living zones and intercontinental nonstop reach.",
    image: FLEET_IMAGES.heavy,
  },
];

type ImgStage = "primary" | "fallback" | "gradient";

function FleetCardPhoto({
  image,
  category,
  eager,
  isActive,
  onSettled,
}: {
  image: FleetImageMeta;
  category: AircraftCategory;
  eager: boolean;
  isActive: boolean;
  onSettled: () => void;
}) {
  const [stage, setStage] = useState<ImgStage>("primary");

  if (stage === "gradient") {
    return (
      <div
        aria-label={category}
        className="absolute inset-0 flex items-center justify-center transition-transform duration-1000 ease-out"
        style={{
          background: "linear-gradient(155deg, #0B1320 0%, #162338 58%, #C9A96A 100%)",
        }}
      >
        <span className="font-serif-accent text-3xl text-ivory/40">{category}</span>
      </div>
    );
  }

  const activeSrc = stage === "primary" ? image.src : image.fallback;

  return (
    <div data-fleet-parallax className="absolute -inset-x-5 inset-y-0 will-change-transform">
      <img
        src={activeSrc}
        alt={image.alt}
        width={1200}
        height={1500}
        loading="lazy"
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
        className={`h-full w-full object-cover transition-transform duration-[1400ms] ease-out will-change-transform ${
          isActive ? "scale-[1.06]" : "scale-100"
        }`}
      />
    </div>
  );
}

export function FleetSection({
  onSelectJet,
}: {
  onSelectJet: (category: AircraftCategory) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const refreshTimerRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const handleImageSettled = useCallback(() => {
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = window.setTimeout(() => {
      refreshTimerRef.current = null;
      ScrollTrigger.refresh();
    }, 250);
  }, []);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    const mm = gsap.matchMedia();

    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      const getScrollAmount = () => Math.max(0, track.scrollWidth - section.clientWidth + 40);

      const horizontalTween = gsap.to(track, {
        x: () => -getScrollAmount(),
        ease: "none",
        scrollTrigger: {
          trigger: section,
          pin: true,
          pinSpacing: true,
          scrub: 0.7,
          start: "top top",
          end: () => `+=${getScrollAmount()}`,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const idx = Math.min(
              FLEET.length - 1,
              Math.max(0, Math.round(self.progress * (FLEET.length - 1))),
            );
            setActiveIndex(idx);
          },
        },
      });

      const parallaxLayers = track.querySelectorAll<HTMLElement>("[data-fleet-parallax]");
      parallaxLayers.forEach((layer) => {
        gsap.fromTo(
          layer,
          { xPercent: -3 },
          {
            xPercent: 3,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top bottom",
              end: () => `+=${getScrollAmount() + window.innerHeight}`,
              scrub: 0.7,
              invalidateOnRefresh: true,
            },
          },
        );
      });

      return () => {
        horizontalTween.scrollTrigger?.kill();
      };
    });

    return () => mm.revert();
  }, []);

  // Keep active indicator synced while swiping on mobile
  const handleMobileScroll = () => {
    const track = trackRef.current;
    if (!track || window.innerWidth >= 768) return;
    const cards = Array.from(track.children) as HTMLElement[];
    if (!cards.length) return;
    const center = track.scrollLeft + track.clientWidth / 2;
    let closest = 0;
    let minDist = Infinity;
    cards.forEach((card, i) => {
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const d = Math.abs(center - cardCenter);
      if (d < minDist) {
        minDist = d;
        closest = i;
      }
    });
    setActiveIndex(closest);
  };

  return (
    <section
      id="fleet"
      ref={sectionRef}
      aria-label="AERIS aircraft fleet"
      className="relative bg-ivory text-night py-16 md:py-20 overflow-x-clip"
    >
      <div className="mx-auto max-w-[1320px] px-6 md:px-10 mb-8 md:mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-night/55">
            The Fleet
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl md:text-5xl font-normal tracking-[-0.03em] leading-[1.06] text-night text-balance">
            Four classes, matched to{" "}
            <span className="font-serif-accent text-[1.1em]">distance.</span>
          </h2>
        </div>

        <p className="text-xs text-night/60 tracking-[0.04em]">
          0{activeIndex + 1} / 0{FLEET.length} — {FLEET[activeIndex].category}
        </p>
      </div>

      {/* Desktop horizontal track / Mobile swipeable row with scroll-snap */}
      <div
        ref={trackRef}
        onScroll={handleMobileScroll}
        className="flex gap-5 md:gap-6 px-6 md:px-10 overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none no-scrollbar will-change-transform"
      >
        {FLEET.map((item, idx) => {
          const isActive = idx === activeIndex;
          return (
            <article
              key={item.id}
              onMouseEnter={() => setActiveIndex(idx)}
              className={`snap-center shrink-0 w-[82vw] sm:w-[66vw] md:w-[400px] lg:w-[430px] aspect-[3/4] md:aspect-[4/5] relative overflow-hidden rounded-2xl border transition-all duration-500 flex flex-col justify-between p-6 sm:p-8 bg-night text-ivory ${
                isActive
                  ? "border-gold/55 md:scale-[1.03] shadow-[0_28px_70px_-24px_rgba(11,19,32,0.45)] grayscale-0 opacity-100"
                  : "border-ivory/15 md:scale-[0.97] md:grayscale-[0.3] md:opacity-75"
              }`}
            >
              {/* Full-bleed aircraft photograph */}
              <FleetCardPhoto
                image={item.image}
                category={item.category}
                eager={idx === 0}
                isActive={isActive}
                onSettled={handleImageSettled}
              />

              {/* Bottom night-to-transparent gradient scrim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(11,19,32,0.42) 0%, rgba(11,19,32,0.08) 34%, rgba(11,19,32,0.72) 64%, rgba(11,19,32,0.96) 100%)",
                }}
              />

              {/* Top-left small-caps class index */}
              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[11px] font-medium tracking-[0.2em] uppercase text-gold">
                  Class 0{idx + 1}
                </span>
              </div>

              {/* Bottom card details */}
              <div className="relative z-10 flex flex-col">
                <p className="text-xs font-medium tracking-[0.04em] text-mist/90">
                  {item.models}
                </p>

                <h3 className="mt-1.5 font-serif-accent text-3xl sm:text-4xl leading-[1.05] text-ivory">
                  {item.category}
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-ivory/80 line-clamp-2">
                  {item.note}
                </p>

                {/* Three spec chips with thin gold dividers */}
                <dl className="mt-5 grid grid-cols-3 divide-x divide-gold/35 border-y border-gold/25 py-3">
                  <div className="pr-3">
                    <dt className="text-[10px] tracking-[0.14em] uppercase text-mist/70">
                      Seats
                    </dt>
                    <dd className="mt-0.5 text-xs sm:text-sm font-semibold tabular-nums text-ivory">
                      {item.seats}
                    </dd>
                  </div>
                  <div className="px-3">
                    <dt className="text-[10px] tracking-[0.14em] uppercase text-mist/70">
                      Range
                    </dt>
                    <dd className="mt-0.5 text-xs sm:text-sm font-semibold tabular-nums text-ivory">
                      {item.range}
                    </dd>
                  </div>
                  <div className="pl-3">
                    <dt className="text-[10px] tracking-[0.14em] uppercase text-mist/70">
                      Cruise
                    </dt>
                    <dd className="mt-0.5 text-xs sm:text-sm font-semibold tabular-nums text-ivory">
                      {item.speed}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => onSelectJet(item.category)}
                  className="group/btn mt-4 inline-flex w-fit items-center gap-2 text-xs font-semibold tracking-[0.08em] uppercase text-gold hover:text-ivory transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-4"
                >
                  <span>Request this jet</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover/btn:translate-x-1.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Caption under section */}
      <div className="mx-auto max-w-[1320px] px-6 md:px-10 mt-6">
        <p className="text-[11px] tracking-[0.04em] text-night/55">
          Representative aircraft. Final aircraft subject to availability. Photography via Unsplash.
        </p>
      </div>
    </section>
  );
}
