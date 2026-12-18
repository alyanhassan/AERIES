import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export type RevealMode = "lines" | "words" | "chars";

interface Token {
  text: string;
  accent: boolean;
}

function parseTokens(text: string): Token[] {
  return text.split(" ").map((raw) => {
    const match = raw.match(/^\*([^*]+)\*([.,!?;:]*)$/);
    if (match) {
      return { text: match[1] + (match[2] || ""), accent: true };
    }
    return { text: raw, accent: false };
  });
}

interface RevealTextProps {
  text: string;
  mode?: RevealMode;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  className?: string;
  accentClassName?: string;
  immediate?: boolean;
  delay?: number;
  start?: string;
}

export function RevealText({
  text,
  mode = "words",
  as: Tag = "p",
  className = "",
  accentClassName = "font-serif-accent text-[1.08em]",
  immediate = false,
  delay = 0,
  start = "top 85%",
}: RevealTextProps) {
  const rootRef = useRef<HTMLElement>(null);
  const [lineGroups, setLineGroups] = useState<Token[][] | null>(null);
  const [resizeTick, setResizeTick] = useState(0);

  const tokens = parseTokens(text);

  // Measure visual lines when mode === "lines" after fonts are ready & on resize
  useEffect(() => {
    if (mode !== "lines") return;
    const el = rootRef.current;
    if (!el) return;

    let cancelled = false;

    const measureLines = () => {
      if (cancelled || !rootRef.current) return;
      const measureSpans = rootRef.current.querySelectorAll<HTMLElement>("[data-measure-word]");
      if (!measureSpans.length) return;

      const groups: Token[][] = [];
      let currentTop: number | null = null;
      let currentGroup: Token[] = [];

      measureSpans.forEach((span, idx) => {
        const top = Math.round(span.offsetTop);
        if (currentTop === null || Math.abs(top - currentTop) <= 4) {
          currentTop = top;
          currentGroup.push(tokens[idx]);
        } else {
          groups.push(currentGroup);
          currentGroup = [tokens[idx]];
          currentTop = top;
        }
      });
      if (currentGroup.length) groups.push(currentGroup);
      setLineGroups(groups);
    };

    const runMeasure = async () => {
      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
      } catch {
        // ignore
      }
      if (!cancelled) {
        requestAnimationFrame(measureLines);
      }
    };

    void runMeasure();

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        setLineGroups(null);
        setResizeTick((t) => t + 1);
      }, 180);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, mode, resizeTick]);

  // Animate once ready
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (mode === "lines" && !lineGroups) return;

    let cancelled = false;
    let ctx: gsap.Context | null = null;

    const setup = async () => {
      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
      } catch {
        // ignore
      }
      if (cancelled || !rootRef.current) return;

      const mm = gsap.matchMedia();

      ctx = gsap.context(() => {
        mm.add("(prefers-reduced-motion: no-preference)", () => {
          if (mode === "lines") {
            const lines = el.querySelectorAll<HTMLElement>("[data-rt-line]");
            gsap.fromTo(
              lines,
              { yPercent: 110, skewY: 3, opacity: 0.001 },
              {
                yPercent: 0,
                skewY: 0,
                opacity: 1,
                duration: 0.85,
                stagger: 0.08,
                delay,
                ease: "power4.out",
                ...(immediate
                  ? {}
                  : {
                      scrollTrigger: {
                        trigger: el,
                        start,
                        once: true,
                      },
                    }),
              },
            );
          } else if (mode === "words") {
            const words = el.querySelectorAll<HTMLElement>("[data-rt-word]");
            const useBlur = window.innerWidth >= 768 && words.length <= 40;
            gsap.fromTo(
              words,
              useBlur
                ? { opacity: 0, y: "0.3em", filter: "blur(10px)" }
                : { opacity: 0, y: "0.3em" },
              {
                opacity: 1,
                y: 0,
                ...(useBlur ? { filter: "blur(0px)" } : {}),
                duration: 0.8,
                stagger: 0.045,
                delay,
                ease: "power3.out",
                ...(immediate
                  ? {}
                  : {
                      scrollTrigger: {
                        trigger: el,
                        start,
                        once: true,
                      },
                    }),
              },
            );
          } else {
            const chars = el.querySelectorAll<HTMLElement>("[data-rt-char]");
            gsap.fromTo(
              chars,
              { opacity: 0, x: "0.28em", y: "0.35em" },
              {
                opacity: 1,
                x: 0,
                y: 0,
                duration: 0.7,
                stagger: 0.025,
                delay,
                ease: "power3.out",
                ...(immediate
                  ? {}
                  : {
                      scrollTrigger: {
                        trigger: el,
                        start,
                        once: true,
                      },
                    }),
              },
            );
          }
        });

        mm.add("(prefers-reduced-motion: reduce)", () => {
          const targets = el.querySelectorAll<HTMLElement>(
            "[data-rt-line], [data-rt-word], [data-rt-char]",
          );
          gsap.set(targets, {
            opacity: 1,
            y: 0,
            yPercent: 0,
            x: 0,
            skewY: 0,
            filter: "none",
          });
        });
      }, el);
    };

    void setup();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [mode, lineGroups, immediate, delay, start, text]);

  if (mode === "lines") {
    return (
      <Tag
        ref={rootRef as never}
        className={`relative ${className}`}
        aria-label={text.replace(/\*/g, "")}
      >
        {!lineGroups ? (
          <span aria-hidden="true" className="block opacity-0">
            {tokens.map((tok, i) => (
              <span
                key={i}
                data-measure-word
                className={`inline-block mr-[0.26em] ${tok.accent ? accentClassName : ""}`}
              >
                {tok.text}
              </span>
            ))}
          </span>
        ) : (
          <span aria-hidden="true" className="block">
            {lineGroups.map((group, gi) => (
              <span key={gi} className="block overflow-hidden">
                <span data-rt-line className="block will-change-transform">
                  {group.map((tok, ti) => (
                    <span
                      key={ti}
                      className={`inline-block mr-[0.26em] ${tok.accent ? accentClassName : ""}`}
                    >
                      {tok.text}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </span>
        )}
      </Tag>
    );
  }

  if (mode === "chars") {
    return (
      <Tag
        ref={rootRef as never}
        className={className}
        aria-label={text.replace(/\*/g, "")}
      >
        <span aria-hidden="true">
          {tokens.map((tok, ti) => (
            <span
              key={ti}
              className={`inline-block whitespace-nowrap ${
                ti < tokens.length - 1 ? "mr-[0.28em]" : ""
              } ${tok.accent ? accentClassName : ""}`}
            >
              {[...tok.text].map((ch, ci) => (
                <span key={ci} data-rt-char className="inline-block will-change-transform">
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </span>
      </Tag>
    );
  }

  return (
    <Tag
      ref={rootRef as never}
      className={className}
      aria-label={text.replace(/\*/g, "")}
    >
      <span aria-hidden="true">
        {tokens.map((tok, idx) => (
          <span
            key={idx}
            data-rt-word
            className={`inline-block will-change-transform ${
              idx < tokens.length - 1 ? "mr-[0.26em]" : ""
            } ${tok.accent ? accentClassName : ""}`}
          >
            {tok.text}
          </span>
        ))}
      </span>
    </Tag>
  );
}
