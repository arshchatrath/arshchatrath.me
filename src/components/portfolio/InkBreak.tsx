import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const clamp = gsap.utils.clamp(0, 1);
function smooth(t: number) {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
}

// One spline for the moving paper edge and its trailing brush lines. The
// leading side lifts first, so the stroke travels across as well as up.
function contour(p: number, width = 0) {
  const lead = smooth((p - .04) / .59);
  const tail = smooth((p - .34) / .62);
  const mid = smooth((p - .19) / .62);
  const a = 78 - 53 * lead;
  const b = 78 - 53 * tail;
  const wave = Math.sin(mid * Math.PI);
  // Pin both ends and send the widest part of the stroke across the page.
  const taper = width * wave;
  // Tuck the coloured layers inside the sheet to avoid an antialiased seam.
  return `M0 ${a} C230 ${a - 30 * wave + taper * (1 - mid)} 630 ${b + 31 * wave + taper * mid} 1000 ${b} V${width ? 8 : -3} H0Z`;
}

const still = contour(.5);

export default function InkBreak({ reverse = false }: { reverse?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const host = wrap.current!;
    if (!reverse) {
      const frame = host.nextElementSibling?.querySelector<HTMLElement>(".story-frame");
      if (!frame) return;
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        // Keep the trigger outside the moving plane. Land before the story pins.
        const present = ({ progress }: ScrollTrigger) => {
          const tilt = 1 - smooth(progress);
          frame.classList.toggle("story-arriving", tilt > 0);
          frame.style.transform = tilt
            ? `perspective(175svh) rotateX(${24 * tilt}deg) scale(${1 - .23 * tilt})`
            : "";
        };
        const entry = ScrollTrigger.create({
          trigger: host, start: "bottom bottom", end: "bottom 15%",
          onUpdate: present, onRefresh: present,
        });
        present(entry);
        return () => {
          entry.kill();
          frame.classList.remove("story-arriving");
          frame.style.removeProperty("transform");
        };
      });
      return () => media.revert();
    }
    const [ink, hairline, accent, sheet] = host.querySelectorAll("path");
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      function render({ progress: p }: ScrollTrigger) {
        sheet.setAttribute("d", contour(p));
        ink.setAttribute("d", contour(p, 23));
        // A second pass cuts through the pigment, leaving a fine sliver.
        accent.setAttribute("d", contour(p, 10));
        hairline.setAttribute("d", contour(p, 13));
      }
      const scroll = ScrollTrigger.create({
        trigger: host, start: "top bottom", end: "bottom top",
        onUpdate: render, onRefresh: render,
      });
      render(scroll);
      return () => {
        scroll.kill();
        ink.removeAttribute("d");
        sheet.setAttribute("d", still);
        accent.removeAttribute("d");
        hairline.removeAttribute("d");
      };
    });
    return () => media.revert();
  }, [reverse]);

  if (!reverse) return <div ref={wrap} aria-hidden="true" className="ink-break story-lead" />;

  return (
    <div ref={wrap} aria-hidden="true" className="ink-break ink-break--ink">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
        <g transform="translate(1000 0) scale(-1 1)">
          <path fill="#009dbc" />
          <path fill="#101113" />
          <path fill="#42dbf5" />
          <path fill="#f1ece2" d={still} />
        </g>
      </svg>
    </div>
  );
}
