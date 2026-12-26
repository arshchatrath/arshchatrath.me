import PortraitBreak from "@/components/portfolio/PortraitBreak";
import { useEffect, useRef, useState } from "react";
import { usePageMeta } from "@/lib/page-meta";
import Preloader from "@/components/Preloader";
import PortfolioNavigation from "@/components/portfolio/PortfolioNavigation";
import HeroSection from "@/components/portfolio/HeroSection";
import AboutSection from "@/components/portfolio/AboutSection";
import StorySection from "@/components/portfolio/StorySection";
import WorkSection from "@/components/portfolio/WorkSection";
import XFactorSection from "@/components/portfolio/XFactorSection";
import FaqSection from "@/components/portfolio/FaqSection";
import ContactSection from "@/components/portfolio/ContactSection";
import CoverSequence from "@/components/portfolio/CoverSequence";
import InkBreak from "@/components/portfolio/InkBreak";
import ScrollRail from "@/components/portfolio/ScrollRail";
import Doodles from "@/components/portfolio/Doodles";
import { useHeroAnimation } from "@/components/portfolio/hooks/useHeroAnimation";
import { useSectionAnimations } from "@/components/portfolio/hooks/useSectionAnimations";
import { usePortfolioScroll } from "@/components/portfolio/hooks/usePortfolioScroll";
import "@/components/portfolio/portfolio.css";

export default function Portfolio() {
  const containerRef  = useRef<HTMLDivElement>(null);
  const progressRef   = useRef<HTMLDivElement>(null);
  const [replay, setReplay] = useState(false);
  const [intro, setIntro] = useState(false);
  // true when the laser opening has already put the name on screen
  const nameEngraved = useRef(false);
  // Separate from `intro`: the hero starts at the loader's snap, but the
  // overlay has to stay mounted until its columns have finished lifting.
  const [loaderGone, setLoaderGone] = useState(false);
  // True once the loader is gone and the browser has a free moment. The rest
  // of the page's animations are built then, not at the hand-over: building
  // all ten sections at once froze a slow phone for ~0.5s right as the loader
  // faded, so the fade skipped straight to its end.
  const [pageReady, setPageReady] = useState(false);
  const skewables = useRef<HTMLElement[]>([]);

  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  usePageMeta(
    "Arsh Chatrath · Product & Growth Builder",
    "Founding Product & Growth Associate at Talkeys (8,000+ users). Led Helix to 12,000+ registrations. ₹8.5L+ revenue for Perplexity. Seeking product & growth internships.",
    "/",
  );

  // The page reveal is gated on the preloader finishing. If that timeline ever
  // stalls, every `.opacity-0` element would stay hidden forever — so force the
  // gate open after a beat no matter what.
  useEffect(() => {
    if (loaderGone) return;
    const t = setTimeout(() => {
      setIntro(true);
      setLoaderGone(true);
    }, 9000);
    return () => clearTimeout(t);
  }, [loaderGone]);
  // Build the rest of the page once the loader has gone, in the browser's
  // next idle moment (with a ceiling, so a busy device still gets it soon).
  useEffect(() => {
    if (!loaderGone) return;
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setPageReady(true), { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(() => setPageReady(true), 150);
    return () => window.clearTimeout(t);
  }, [loaderGone]);
  const lenisRef = usePortfolioScroll(progressRef, skewables, reduceMotion);
  useHeroAnimation(intro, nameEngraved);
  useSectionAnimations(pageReady, containerRef, skewables);

  return (
    <>
      {!loaderGone && (
        <Preloader
          replay={replay}
          onReveal={(engraved) => {
            nameEngraved.current = engraved;
            setIntro(true);
          }}
          onDone={() => setLoaderGone(true)}
        />
      )}

      <div
        ref={containerRef}
        className="text-[#f5f0e8] min-h-screen relative overflow-x-clip"
      >
        {/* Scroll position: a draggable pill on the right edge (replaces the native bar) */}
        <ScrollRail lenisRef={lenisRef} />

        <a href="#portfolio-main" className="portfolio-skip">Skip to main content</a>
        <PortfolioNavigation lenisRef={lenisRef} />
        <main id="portfolio-main" tabIndex={-1}>
          <CoverSequence>
            <HeroSection lenisRef={lenisRef} onReplay={() => {
              if (!loaderGone || reduceMotion) return;
              lenisRef.current?.scrollTo(0, { immediate: true, force: true });
              setReplay(true);
              setIntro(false);
              setLoaderGone(false);
            }} />
          </CoverSequence>
          <div className="paper">
            <Doodles tone="ink" items={[
              { name: "sprig", top: "6%", left: "2%", size: 170, rotate: -8 },
              { name: "plane", top: "3%", right: "6%", size: 190 },
              { name: "sparkles", top: "62%", right: "3%", size: 140 },
            ]} />
            <AboutSection />
          </div>
          <InkBreak />
          <div className="ink-chapter">
            <Doodles tone="paper" items={[
              { name: "moon", top: "4%", right: "4%", size: 150 },
              { name: "sparkles", top: "20%", left: "2%", size: 150 },
              { name: "sprig", top: "45%", right: "2%", size: 180, rotate: 10 },
              { name: "plane", top: "68%", left: "3%", size: 200 },
              { name: "compass", top: "88%", right: "5%", size: 170 },
            ]} />
            <StorySection />
            <WorkSection lenisRef={lenisRef} />
          </div>
          <PortraitBreak />
          <div className="paper">
            <Doodles tone="ink" items={[
              { name: "bulb", top: "3%", right: "3%", size: 150 },
              { name: "compass", top: "38%", left: "1.5%", size: 180 },
              { name: "cup", top: "66%", right: "4%", size: 150 },
              { name: "moon", top: "88%", left: "5%", size: 120 },
            ]} />
            <XFactorSection />
            <FaqSection />
          </div>
          <InkBreak reverse />
          <div className="ink-chapter">
            <Doodles tone="paper" items={[
              { name: "sparkles", top: "8%", left: "36%", size: 120 },
              { name: "cup", top: "70%", left: "52%", size: 120, rotate: -6 },
            ]} />
            <ContactSection reduceMotion={reduceMotion} />
          </div>
        </main>
      </div>
    </>
  );
}
