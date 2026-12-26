import { lazy, Suspense, useEffect, useState } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import NotFound from "@/pages/not-found";
import Portfolio from "@/pages/Portfolio";
import Figma from "@/pages/Figma";
import { Sarvam, Paytm, Upstox, YesMadam } from "@/pages/Pitch";
import Cursor from "@/components/Cursor";
import RouteTransition from "@/components/RouteTransition";
import Neko from "@/components/Neko";
import ImageScan from "@/components/ImageScan";
import { afterEntrance, deviceTier } from "@/lib/motion";
import { fieldState } from "@/gl/fieldState";

// The WebGL background (and OGL) loads as its own chunk after first paint.
const AmbientField = lazy(() => import("@/gl/AmbientField"));
const Resume = lazy(() => import("@/pages/Resume"));

// Mounted only once the opening has played: building its WebGL context can
// freeze the page for up to a second, which would stall the entrance.
function DeferredField({ path }: { path: string }) {
  const [on, setOn] = useState(false);
  // Wait until a transparent chapter approaches. The cover and paper
  // artwork are opaque and never need a graphics context behind them.
  useEffect(() => {
    if (deviceTier() < 2) return;
    let near: IntersectionObserver | undefined;
    const cancel = afterEntrance(() => {
      const chapters = document.querySelectorAll(".ink-chapter");
      if (!chapters.length) {
        setOn(true);
        return;
      }
      near = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        near?.disconnect();
        setOn(true);
      }, { rootMargin: "150% 0px" });
      chapters.forEach(el => near!.observe(el));
    }, () => fieldState.introDone || path !== "/");
    return () => {
      cancel();
      near?.disconnect();
    };
  }, []);
  return on ? <Suspense fallback={null}><AmbientField /></Suspense> : null;
}

function Router() {
  // resume.<domain> serves the resume as its own landing page.
  const isResumeHost =
    typeof window !== "undefined" &&
    window.location.hostname.startsWith("resume.");

  return (
    <Switch>
      <Route path="/resume" component={Resume} />
      <Route path="/figma" component={Figma} />
      <Route path="/sarvam" component={Sarvam} />
      <Route path="/paytm" component={Paytm} />
      <Route path="/upstox" component={Upstox} />
      <Route path="/yesmadam" component={YesMadam} />
      <Route path="/" component={isResumeHost ? Resume : Portfolio} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const [location] = useLocation();
  const isPitchPage = ["/sarvam", "/paytm", "/upstox", "/yesmadam"].includes(location);

  return (
    <>
      {!isPitchPage && (
        <DeferredField key={location} path={location} />
      )}
      <div className="relative z-10">
        <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
          <Router />
        </Suspense>
      </div>
      {!isPitchPage && (
        <>
          <Neko />
          <Cursor />
          <ImageScan />
          <RouteTransition />
        </>
      )}
    </>
  );
}

export default function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <AppContent />
    </WouterRouter>
  );
}
