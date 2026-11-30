import { lazy, Suspense, useEffect, useState } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import NotFound from "@/pages/not-found";
import Portfolio from "@/pages/Portfolio";
import Resume from "@/pages/Resume";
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

// Mounted only once the opening has played: building its WebGL context can
// freeze the page for up to a second, which would stall the entrance.
function DeferredField({ path }: { path: string }) {
  const [on, setOn] = useState(false);
  // Low-memory machines skip the background field: one WebGL context (the
  // seams) instead of two, and the OGL chunk is never downloaded.
  useEffect(() => {
    if (deviceTier() < 2) return;
    return afterEntrance(() => setOn(true), () => fieldState.introDone || path !== "/");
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
        <DeferredField path={location} />
      )}
      <div className="relative z-10">
        <Router />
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
