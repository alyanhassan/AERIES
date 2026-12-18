import { ArrowUpRight } from "lucide-react";

const NAV_LINKS = [
  { href: "#journey", label: "Journey" },
  { href: "#fleet", label: "Fleet" },
  { href: "#destinations", label: "Destinations" },
  { href: "#on-board", label: "On Board" },
  { href: "#faq", label: "FAQ" },
];

export function AerisNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-night/10 bg-ivory/95">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-8 px-6 py-4 md:px-10">
        <a
          href="#"
          className="text-lg font-semibold tracking-[0.18em] text-night whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-4"
        >
          AERIS
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-[13px] font-medium text-night/75"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-night transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-4"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="shrink-0">
          <a
            href="#quote"
            className="inline-flex items-center gap-2 rounded-full bg-night px-5 py-2.5 text-xs font-medium tracking-[0.06em] text-ivory transition-colors hover:bg-night/90 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2"
          >
            <span>Request a flight</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}
