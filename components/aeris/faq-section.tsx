import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Plus } from "lucide-react";

interface FaqItem {
  id: string;
  num: string;
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    id: "pricing",
    num: "01",
    question: "How is charter pricing structured?",
    answer:
      "Every quote is a single all-in figure covering aircraft flight hours, crew, fuel, landing fees, handling and applicable taxes. Nothing is added after touchdown, and no membership retainer is required.",
  },
  {
    id: "speed",
    num: "02",
    question: "How quickly can a flight be arranged?",
    answer:
      "Regional departures regularly lift within four hours of brief confirmation. International sectors requiring diplomatic or overflight clearances are typically coordinated within twelve to twenty-four hours.",
  },
  {
    id: "baggage",
    num: "03",
    question: "What is your policy on baggage and pets?",
    answer:
      "Pets travel beside you in the cabin at no additional fee—we ask only for current vaccination papers on cross-border legs. Skis, golf trunks and outsize cases are matched to hold geometry before dispatch.",
  },
  {
    id: "safety",
    num: "04",
    question: "How are aircraft and operators vetted?",
    answer:
      "We charter exclusively with AOC-certified operators holding WYVERN Wingman or ARGUS Platinum audits. Every mission flies with two type-rated captains and verified current maintenance logs.",
  },
  {
    id: "payment",
    num: "05",
    question: "How is payment handled before departure?",
    answer:
      "Flights are confirmed upon wire settlement or corporate card authorization prior to wheels up. Dedicated accounts for frequent flyers may settle on a consolidated monthly flight ledger.",
  },
  {
    id: "cancellations",
    num: "06",
    question: "What if my schedule shifts or cancels?",
    answer:
      "Departure hours adjust freely at your call before positioning begins. Cancellations made more than seventy-two hours prior carry no fee; inside that window, exact terms appear plainly on your one-page brief.",
  },
];

function FaqEditorialRow({
  item,
  isOpen,
  onToggle,
}: {
  item: FaqItem;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const answerInnerRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const panel = panelRef.current;
    const inner = answerInnerRef.current;
    if (!panel || !inner) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      panel.style.height = isOpen ? "auto" : "0px";
      panel.style.opacity = isOpen ? "1" : "0";
      inner.style.transform = "none";
      return;
    }

    gsap.killTweensOf([panel, inner]);
    if (isOpen) {
      gsap.to(panel, {
        height: "auto",
        opacity: 1,
        duration: 0.45,
        ease: "power3.out",
      });
      gsap.fromTo(
        inner,
        { yPercent: 28, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.45, delay: 0.08, ease: "power3.out" },
      );
    } else {
      gsap.to(panel, {
        height: 0,
        opacity: 0,
        duration: 0.3,
        ease: "power2.inOut",
      });
    }
  }, [isOpen]);

  return (
    <div className="group relative border-b border-ivory/15 overflow-hidden">
      {/* Desktop Gold Wash Sweep from Left */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gold -translate-x-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] md:group-hover:translate-x-0"
      />

      <div className="relative z-10">
        <button
          type="button"
          data-cursor={isOpen ? "Close" : "Open"}
          aria-expanded={isOpen}
          aria-controls={`faq-answer-${item.id}`}
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-6 py-7 sm:py-9 px-4 sm:px-6 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-[-2px]"
        >
          <div className="flex items-baseline gap-5 sm:gap-10">
            <span className="text-xs font-medium tracking-[0.18em] tabular-nums text-gold transition-colors duration-300 md:group-hover:text-night shrink-0">
              {item.num}
            </span>
            <span
              style={{
                fontFamily: '"Instrument Serif", Georgia, serif',
                fontSize: "clamp(28px, 3.6vw, 56px)",
              }}
              className="font-normal leading-[1.05] tracking-[-0.015em] text-ivory transition-colors duration-300 md:group-hover:text-night"
            >
              {item.question}
            </span>
          </div>

          <Plus
            className={`h-6 w-6 shrink-0 text-gold transition-all duration-300 md:group-hover:text-night ${
              isOpen ? "rotate-45" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        <div
          id={`faq-answer-${item.id}`}
          ref={panelRef}
          style={{ height: 0, opacity: 0, overflow: "hidden" }}
        >
          <div className="px-4 sm:px-6 pb-8 pl-12 sm:pl-[88px] overflow-hidden">
            <p
              ref={answerInnerRef}
              className="max-w-[66ch] text-sm sm:text-base leading-[1.7] text-ivory/80 transition-colors duration-300 md:group-hover:text-night/90"
            >
              {item.answer}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FaqSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const [openId, setOpenId] = useState<string | null>("pricing");

  useEffect(() => {
    const section = sectionRef.current;
    const marquee = marqueeRef.current;
    if (!section || !marquee) return;

    let tween: gsap.core.Tween | null = null;
    let isVisible = false;

    const syncPlayback = () => {
      if (!tween) return;
      if (isVisible && !document.hidden) tween.play();
      else tween.pause();
    };

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      tween = gsap.to(marquee, {
        xPercent: -50,
        duration: 36,
        repeat: -1,
        ease: "none",
        paused: true,
      });
      syncPlayback();
    });

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        syncPlayback();
      },
      { rootMargin: "120px 0px", threshold: 0 },
    );
    io.observe(section);
    document.addEventListener("visibilitychange", syncPlayback);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      mm.revert();
    };
  }, []);

  return (
    <section
      id="faq"
      ref={sectionRef}
      aria-label="Frequently asked questions"
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }}
      className="relative bg-night text-ivory py-24 sm:py-32 border-t border-ivory/10 overflow-hidden"
    >
      {/* Low-opacity outline background marquee */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden select-none opacity-40"
      >
        <div ref={marqueeRef} className="flex w-max whitespace-nowrap will-change-transform">
          {[0, 1].map((dup) => (
            <span
              key={dup}
              style={{
                WebkitTextStroke: "1px rgba(244, 239, 230, 0.14)",
                color: "transparent",
                fontFamily: '"Instrument Serif", Georgia, serif',
              }}
              className="text-[110px] sm:text-[160px] tracking-[0.02em] pr-10"
            >
              Safety • Pricing • Baggage • Pets • Cancellations •{" "}
            </span>
          ))}
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-[1320px] px-6 md:px-10">
        <div className="mb-14">
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-gold">
            Editorial Index
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl md:text-5xl font-normal tracking-[-0.03em] leading-[1.06] text-ivory">
            Questions, answered{" "}
            <span className="font-serif-accent text-[1.1em]">plainly.</span>
          </h2>
        </div>

        <div className="border-t border-ivory/15">
          {FAQS.map((item) => (
            <FaqEditorialRow
              key={item.id}
              item={item}
              isOpen={openId === item.id}
              onToggle={() => setOpenId((prev) => (prev === item.id ? null : item.id))}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
