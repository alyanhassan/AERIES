import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type StatementSegment = {
  text: string;
  serif?: boolean;
};

const STATEMENT_WORDS: StatementSegment[] = [
  { text: "Time" },
  { text: "is" },
  { text: "the" },
  { text: "only" },
  { text: "part" },
  { text: "of" },
  { text: "a" },
  { text: "journey" },
  { text: "you" },
  { text: "cannot" },
  { text: "replace." },
  { text: "When" },
  { text: "the" },
  { text: "concourse," },
  { text: "the" },
  { text: "boarding" },
  { text: "call" },
  { text: "and" },
  { text: "the" },
  { text: "layover" },
  { text: "disappear," },
  { text: "flight" },
  { text: "returns" },
  { text: "to" },
  { text: "what" },
  { text: "it" },
  { text: "was" },
  { text: "meant" },
  { text: "to" },
  { text: "be:" },
  { text: "quiet", serif: true },
  { text: "passage" },
  { text: "between" },
  { text: "the" },
  { text: "places" },
  { text: "that" },
  { text: "matter," },
  { text: "arriving" },
  { text: "as" },
  { text: "unhurried", serif: true },
  { text: "as" },
  { text: "you" },
  { text: "left." },
];

export function StatementSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const words = el.querySelectorAll<HTMLElement>("[data-stmt-word]");
      gsap.set(words, { opacity: 0.15 });

      gsap.to(words, {
        opacity: 1,
        stagger: 0.08,
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: "top 75%",
          end: "bottom 55%",
          scrub: 0.4,
        },
      });
    });

    mm.add("(prefers-reduced-motion: reduce)", () => {
      const words = el.querySelectorAll<HTMLElement>("[data-stmt-word]");
      gsap.set(words, { opacity: 1 });
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Flight manifesto"
      className="bg-ivory text-night py-24 sm:py-32 md:py-40"
    >
      <div className="mx-auto max-w-[960px] px-6 md:px-10 text-center">
        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-night/55 mb-8">
          Fly on your own terms
        </p>
        <h2 className="text-[28px] sm:text-[38px] md:text-[46px] font-normal leading-[1.24] tracking-[-0.025em] text-night text-balance">
          {STATEMENT_WORDS.map((seg, idx) => (
            <span
              key={idx}
              data-stmt-word
              className={`inline-block mr-[0.26em] ${
                seg.serif ? "font-serif-accent text-[1.1em] text-night" : ""
              }`}
            >
              {seg.text}
            </span>
          ))}
        </h2>
      </div>
    </section>
  );
}
