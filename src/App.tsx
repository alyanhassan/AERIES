/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CabinToSkyFilmHero } from "@/components/ui/cabin-to-sky-film-hero";
import { Preloader } from "@/components/aeris/preloader";
import { AerisNav } from "@/components/aeris/aeris-nav";
import { StatementSection } from "@/components/aeris/statement-section";
import { JourneySection } from "@/components/aeris/journey-section";
import { FleetSection, type AircraftCategory } from "@/components/aeris/fleet-section";
import { NumbersSection } from "@/components/aeris/numbers-section";
import { DestinationsSection } from "@/components/aeris/destinations-section";
import { OnBoardSection } from "@/components/aeris/on-board-section";
import { WordsFromCabinSection } from "@/components/aeris/words-section";
import { QuoteSection } from "@/components/aeris/quote-section";
import { FaqSection } from "@/components/aeris/faq-section";
import { FinalCtaAndFooter } from "@/components/aeris/final-cta-footer";
import { ScrollProgressLine } from "@/components/motion/scroll-progress";
import { CustomCursor } from "@/components/motion/custom-cursor";

gsap.registerPlugin(ScrollTrigger);
gsap.config({ force3D: true });
gsap.ticker.lagSmoothing(500, 33);
ScrollTrigger.config({ ignoreMobileResize: true });

export default function App() {
  const [selectedJet, setSelectedJet] = useState<AircraftCategory | undefined>(undefined);
  const [selectedDestination, setSelectedDestination] = useState<string | undefined>(undefined);

  useEffect(() => {
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 250);
    };

    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const scrollToQuote = () => {
    const el = document.getElementById("quote");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSelectJet = (category: AircraftCategory) => {
    setSelectedJet(category);
    scrollToQuote();
  };

  const handleSelectDestination = (city: string) => {
    setSelectedDestination(city);
    scrollToQuote();
  };

  return (
    <>
      <Preloader />
      <ScrollProgressLine />
      <CustomCursor />
      <main className="w-full min-h-screen bg-ivory text-night">
        <CabinToSkyFilmHero />
        <AerisNav />
        <StatementSection />
        <JourneySection />
        <FleetSection onSelectJet={handleSelectJet} />
        <NumbersSection />
        <DestinationsSection onSelectDestination={handleSelectDestination} />
        <OnBoardSection />
        <WordsFromCabinSection />
        <QuoteSection
          preselectedJet={selectedJet}
          preselectedDestination={selectedDestination}
        />
        <FaqSection />
        <FinalCtaAndFooter />
      </main>
    </>
  );
}
