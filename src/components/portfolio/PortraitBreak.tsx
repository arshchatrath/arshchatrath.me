import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const ease = (p: number) => {
  const t = Math.min(1, Math.max(0, p));
  return t * t * (3 - 2 * t);
};

// The incoming page sits under the camera for its last viewport. Opening
// the iris reveals live content, keeping anchor links and reverse scroll intact.
export default function PortraitBreak() {
  const scene = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const host = scene.current!;
    const frame = host.querySelector<HTMLElement>(".iris-frame")!;
    const panel = host.querySelector<HTMLElement>(".iris-panel")!;
    const photo = host.querySelector<HTMLElement>(".iris-photo")!;
    const rays = host.querySelector<HTMLElement>(".iris-rays")!;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      function draw({ progress: p }: ScrollTrigger) {
        // Start pushing in during the approach, then clear the eye in one beat.
        const entry = ease(p / .66);
        const push = ease((p - .55) / .39);
        const open = ease((p - .81) / .19);
        const scale = 1 + push * push * 1.65;
        panel.style.transform = `rotate(${-9 * (1-entry)}deg) scale(${.55 + .45*entry + 2.5*push})`;
        photo.style.transform = `scale(${scale})`;
        rays.style.transform = `rotate(${p * 14}deg) scale(${.36 + entry * .64 + push})`;
        frame.style.setProperty("--radius", (open * 76) + "vmax");
        frame.style.setProperty("--rim", (Math.sin(open * Math.PI) * 2.2) + "vmax");
        frame.style.visibility = p >= 1 ? "hidden" : "visible";
      }
      const trigger = ScrollTrigger.create({
        trigger: host, start: "top bottom", end: () => "bottom " + frame.offsetHeight + "px",
        onUpdate: draw, onRefresh: draw,
      });
      draw(trigger);
      return () => trigger.kill();
    });
    return () => media.revert();
  }, []);

  return (
    <div ref={scene} className="ink-break portrait-break" aria-hidden="true">
      <div className="iris-frame">
        <div className="iris-rays">
          <svg viewBox="-500 -500 1000 1000">
            {Array.from({ length: 112 }, (_, i) => (
              <path key={i} transform={`rotate(${360*i/112})`}
                d={`M-1 -500 L0 -${78+(i*73)%147} L${i%6 ? 1 : 6} -500Z`}
                fill={i%5 ? "#0089a6" : "#f1ece2"} opacity={i%3 ? .42 : .8} />
            ))}
          </svg>
        </div>
        <div className="iris-panel">
          <img className="iris-photo" data-no-scan alt="" src="/img/venn-halftone.webp" loading="lazy" decoding="async" />
        </div>
      </div>
    </div>
  );
}
