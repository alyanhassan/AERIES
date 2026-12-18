import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

interface DestinationPin {
  id: string;
  city: string;
  airport: string;
  flightTime: string;
  note: string;
  x: number;
  y: number;
  isHub?: boolean;
}

const PINS: DestinationPin[] = [
  {
    id: "karachi",
    city: "Karachi",
    airport: "OPKC · Jinnah",
    flightTime: "Home Base",
    note: "AERIS Hangar 7 dispatch hub with direct private apron access.",
    x: 685,
    y: 270,
    isHub: true,
  },
  {
    id: "dubai",
    city: "Dubai",
    airport: "OMDW · Al Maktoum VIP",
    flightTime: "2h 05m",
    note: "Private VIP terminal clearance in ten minutes from touchdown.",
    x: 590,
    y: 266,
  },
  {
    id: "maldives",
    city: "Maldives",
    airport: "VRMM · Velana Executive",
    flightTime: "4h 10m",
    note: "Direct seaplane dock transfer steps from your parked cabin.",
    x: 725,
    y: 372,
  },
  {
    id: "istanbul",
    city: "Istanbul",
    airport: "LTFM · General Aviation",
    flightTime: "5h 25m",
    note: "Where Europe meets the Bosphorus without terminal congestion.",
    x: 425,
    y: 175,
  },
  {
    id: "geneva",
    city: "Geneva",
    airport: "LSGG · Cointrin Private",
    flightTime: "7h 15m",
    note: "Gateway to Lake Geneva and forty-minute Alpine heli transfers.",
    x: 278,
    y: 148,
  },
  {
    id: "london",
    city: "London",
    airport: "EGLF · Farnborough",
    flightTime: "8h 05m",
    note: "Dedicated private aviation airfield thirty-five minutes west of Mayfair.",
    x: 222,
    y: 120,
  },
];

// Generate a clean dotted continental silhouette grid in SVG space (960 x 440)
function buildWorldDots(): { x: number; y: number }[] {
  const regions: Array<[number, number, number, number]> = [
    // UK & Western Europe
    [190, 95, 290, 175],
    // Mediterranean & Anatolia
    [280, 155, 460, 210],
    // North & East Africa
    [210, 215, 470, 355],
    // Arabian Peninsula & Levant
    [470, 200, 620, 295],
    // South Asia & Pakistan/India
    [625, 205, 775, 330],
    // Indian Ocean islands & Maldives
    [705, 345, 755, 390],
    // Northern & Central Eurasia
    [320, 60, 810, 195],
  ];

  const dots: { x: number; y: number }[] = [];
  for (let gx = 160; gx <= 840; gx += 16) {
    for (let gy = 55; gy <= 405; gy += 16) {
      const inside = regions.some(([x0, y0, x1, y1]) => gx >= x0 && gx <= x1 && gy >= y0 && gy <= y1);
      if (inside) {
        // Organic edge trim using deterministic trig hash
        const hash = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
        if (hash - Math.floor(hash) > 0.22) {
          dots.push({ x: gx, y: gy });
        }
      }
    }
  }
  return dots;
}

const WORLD_DOTS = buildWorldDots();

function arcPath(from: DestinationPin, to: DestinationPin): string {
  const mx = (from.x + to.x) / 2;
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const my = (from.y + to.y) / 2 - dist * 0.24;
  return `M ${from.x} ${from.y} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${to.x} ${to.y}`;
}

export function DestinationsSection({
  onSelectDestination,
}: {
  onSelectDestination: (city: string) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeId, setActiveId] = useState<string>("dubai");

  const hub = PINS[0];
  const activePin = PINS.find((p) => p.id === activeId) ?? PINS[1];

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const tweens: gsap.core.Tween[] = [];
    let isVisible = false;

    const syncPlayback = () => {
      const shouldPlay = isVisible && !document.hidden;
      tweens.forEach((tw) => {
        if (shouldPlay) tw.play();
        else tw.pause();
      });
    };

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const arcs = el.querySelectorAll<SVGPathElement>("[data-route-arc]");
      arcs.forEach((arc) => {
        const tw = gsap.to(arc, {
          strokeDashoffset: -36,
          duration: 2.2,
          repeat: -1,
          ease: "none",
          paused: true,
        });
        tweens.push(tw);
      });
    });

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        syncPlayback();
      },
      { rootMargin: "100px 0px", threshold: 0 },
    );
    io.observe(el);

    document.addEventListener("visibilitychange", syncPlayback);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      mm.revert();
    };
  }, []);

  return (
    <section
      id="destinations"
      ref={sectionRef}
      aria-label="AERIS destination network"
      className="bg-ivory text-night py-24 sm:py-32"
    >
      <div className="mx-auto max-w-[1320px] px-6 md:px-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-night/55">
              Destinations
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl md:text-5xl font-normal tracking-[-0.03em] leading-[1.06] text-night text-balance">
              Direct arcs across{" "}
              <span className="font-serif-accent text-[1.1em]">continents.</span>
            </h2>
          </div>

          <div className="lg:col-span-5 flex flex-wrap gap-2">
            {PINS.map((pin) => {
              const selected = pin.id === activePin.id;
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => setActiveId(pin.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-gold ${
                    selected
                      ? "border-night bg-night text-ivory"
                      : "border-night/15 bg-ivory text-night/75 hover:border-night/40"
                  }`}
                >
                  {pin.city}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Dotted Map + Selected Route Card */}
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 relative rounded-2xl border border-night/12 bg-night p-4 sm:p-6 overflow-hidden">
            <svg
              viewBox="140 40 720 380"
              className="w-full h-auto"
              role="img"
              aria-label="Interactive route map connecting Karachi to Dubai, Maldives, Istanbul, Geneva and London"
            >
              {/* Dotted regional landmass */}
              {WORLD_DOTS.map((d, i) => (
                <circle key={i} cx={d.x} cy={d.y} r="1.7" fill="#BCD4E6" fillOpacity="0.22" />
              ))}

              {/* Animated dashed flight arcs from Karachi */}
              {PINS.filter((p) => !p.isHub).map((pin) => {
                const isSelected = pin.id === activePin.id;
                return (
                  <path
                    key={pin.id}
                    data-route-arc
                    d={arcPath(hub, pin)}
                    fill="none"
                    stroke={isSelected ? "#E8714A" : "#C9A96A"}
                    strokeOpacity={isSelected ? 0.95 : 0.45}
                    strokeWidth={isSelected ? "2.2" : "1.4"}
                    strokeDasharray="6 6"
                  />
                );
              })}

              {/* Destination pins */}
              {PINS.map((pin) => {
                const isSelected = pin.id === activePin.id;
                return (
                  <g
                    key={pin.id}
                    transform={`translate(${pin.x}, ${pin.y})`}
                    className="cursor-pointer"
                    onMouseEnter={() => setActiveId(pin.id)}
                    onClick={() => setActiveId(pin.id)}
                    role="button"
                    tabIndex={0}
                    aria-label={`${pin.city}, ${pin.flightTime}`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActiveId(pin.id);
                      }
                    }}
                  >
                    {/* Soft glow halo */}
                    <circle
                      r={isSelected ? "16" : "10"}
                      fill={pin.isHub ? "#E8714A" : "#C9A96A"}
                      fillOpacity={isSelected ? "0.28" : "0.14"}
                    />
                    <circle
                      r={isSelected ? "6" : "4.5"}
                      fill={pin.isHub ? "#E8714A" : isSelected ? "#F4EFE6" : "#C9A96A"}
                      stroke="#0B1320"
                      strokeWidth="1.5"
                    />
                    <text
                      x={pin.x < 350 ? -10 : 10}
                      y="4"
                      textAnchor={pin.x < 350 ? "end" : "start"}
                      fill={isSelected ? "#F4EFE6" : "#BCD4E6"}
                      fontSize="12"
                      fontWeight={isSelected ? "600" : "400"}
                      style={{ fontFamily: '"Hanken Grotesk", sans-serif' }}
                    >
                      {pin.city}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-night/12 bg-ivory p-7 sm:p-8">
            <div>
              <div className="flex items-center justify-between gap-4 border-b border-night/10 pb-4">
                <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-night/55">
                  {activePin.isHub ? "Primary Base" : "Nonstop Sector"}
                </span>
                <span className="text-xs font-medium tabular-nums text-coral">
                  {activePin.flightTime}
                </span>
              </div>

              <h3 className="mt-6 text-3xl font-medium tracking-[-0.025em] text-night">
                {activePin.city}
              </h3>
              <p className="mt-1 text-xs font-medium tracking-[0.06em] uppercase text-night/55">
                {activePin.airport}
              </p>

              <p className="mt-5 text-sm leading-relaxed text-night/80">{activePin.note}</p>
            </div>

            <div className="mt-8 border-t border-night/10 pt-5">
              <button
                type="button"
                onClick={() => onSelectDestination(activePin.city)}
                className="inline-flex items-center gap-2 rounded-full bg-night px-5 py-2.5 text-xs font-medium tracking-[0.04em] text-ivory hover:bg-night/90 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-gold"
              >
                <span>Plan flight to {activePin.city}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
