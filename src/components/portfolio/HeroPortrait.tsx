import { useEffect, useId, useRef, useState } from "react";

const REVEAL_IMAGE = "/img/hero-reveal.webp";
const PHONE_REVEAL = "/img/hero-reveal-680.webp";
const MAIN_IMAGE = "/img/hero-blue-shirt.webp";
type Sample = { x: number; y: number; born: number; width: number };

// Offset the two sides along the local normal. Curved joins and a tapered
// tail keep a quick stroke continuous, even across sparse pointer samples.
function ribbon(samples: Sample[], now: number) {
  if (samples.length < 2) return "";
  const left: Point[] = [], right: Point[] = [];
  samples.forEach(({ x, y, born, width }, i) => {
    const a = samples[Math.max(0, i - 1)];
    const b = samples[Math.min(samples.length - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = (now - born) / 870;
    const radius = width * Math.sin(Math.PI * Math.pow(Math.max(0, t), .63));
    const k = radius / Math.max(1, Math.hypot(dx, dy));
    left.push({x:x - dy*k, y:y + dx*k});
    right.push({x:x + dy*k, y:y - dx*k});
  });
  const points = left.concat(right.reverse());
  const mid = (a: Point, b: Point) => `${(a.x+b.x)/2} ${(a.y+b.y)/2}`;
  let path = "M" + mid(points[points.length-1],points[0]);
  points.forEach((p,i) => {
    path += `Q${p.x} ${p.y} ${mid(p,points[(i+1)%points.length])}`;
  });
  return path + "Z";
}

const TRAIL_LIFETIME = 1800;
const MAX_STROKES = 48;
type Point = { x: number; y: number };
type Stroke = { node: SVGPathElement; born: number; width: number };
type Bit = { node: SVGTextElement; born: number; x: number; y: number; drift: number };

/** Complementary masks swap the cutouts without leaving the first face underneath. */
export default function HeroPortrait() {
  const id = useId().replace(/:/g, "");
  const hostRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const trailRef = useRef<SVGGElement>(null);
  const binaryRef = useRef<SVGGElement>(null);
  const [revealLoaded, setRevealLoaded] = useState(false);
  const [revealSrc, setRevealSrc] = useState<string>();
  const [portraitSrc, setPortraitSrc] = useState<string>();
  const [mainLoaded, setMainLoaded] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    const svg = svgRef.current;
    const trail = trailRef.current;
    if (!host || !svg || !trail) return;

    const compact = window.matchMedia("(max-width: 800px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const swash = host.querySelector<SVGPathElement>(".portrait-swash")!;
    const trace = host.querySelector<SVGPathElement>(".portrait-trace")!;
    let samples: Sample[] = [];
    let strokes: Stroke[] = [];
    let bits: Bit[] = [];
    let previous: Point | null = null;
    let frame = 0;

    let lastStamp = 0;
    let lastBit = 0;


    const clear = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = null;
      samples = [];
      swash.removeAttribute("d");
      trace.removeAttribute("d");
      strokes.forEach(({ node }) => node.remove());
      strokes = [];
      bits.forEach(({ node }) => node.remove());
      bits = [];
      host.style.setProperty("--portrait-x", "0px");
      host.style.setProperty("--portrait-y", "0px");
    };
    const sync = () => {
      clear();
      setRevealSrc(motion.matches ? undefined : compact.matches ? PHONE_REVEAL : REVEAL_IMAGE);
    };

    let lastPaint = 0;
    const tick = (now: number) => {
      if (now - lastPaint < 1000 / 60 - 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      lastPaint = now;
      if (samples.length) {
        samples = samples.filter(p => now - p.born < 870);
        const d = ribbon(samples, now);
        swash.setAttribute("d", d);
        trace.setAttribute("d", d);
      }
      strokes = strokes.filter((stroke) => {
        const age = (now - stroke.born) / TRAIL_LIFETIME;
        if (age >= 1) {
          stroke.node.remove();
          return false;
        }
        // Hold the image briefly, then taper the brush back into the portrait.
        const fade = Math.max(0, (age - 0.3) / 0.7);
        stroke.node.setAttribute("stroke-width", String(stroke.width * (1 - fade * fade)));
        stroke.node.setAttribute("opacity", String(1 - fade * fade));
        return true;
      });
      bits = bits.filter((bit) => {
        const age = (now - bit.born) / 1600;
        if (age >= 1) {
          bit.node.remove();
          return false;
        }
        bit.node.setAttribute("opacity", String(0.17 * Math.sin(Math.PI * age) * (1 - age)));
        bit.node.setAttribute("x", String(bit.x + bit.drift * age));
        bit.node.setAttribute("y", String(bit.y + age * 75));
        return true;
      });
      frame = strokes.length || bits.length || samples.length ? requestAnimationFrame(tick) : 0;
    };

    const paint = (d: string, width: number, now: number) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", "path");
      node.setAttribute("d", d);
      node.setAttribute("stroke-width", String(width));
      trail.appendChild(node);
      strokes.push({ node, born: now, width });
      if (strokes.length > MAX_STROKES) strokes.shift()?.node.remove();
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const section = host.closest(".hero-section");
    const follow = (event: Event) => {
      const e = event as PointerEvent;
      if (motion.matches || !pointer.matches || e.pointerType === "touch") return;
      const rect = section!.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
      const y = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
      host.style.setProperty("--portrait-x", `${x.toFixed(2)}px`);
      host.style.setProperty("--portrait-y", `${y.toFixed(2)}px`);
    };
    const resetPosition = () => {
      host.style.setProperty("--portrait-x", "0px");
      host.style.setProperty("--portrait-y", "0px");
    };

    const move = (event: PointerEvent) => {
      if (host.dataset.revealReady !== "true" || motion.matches) return;
      const now = performance.now();
      if (previous && now - lastStamp < 12) return;
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      // Inverse transform keeps the trail aligned during the entrance animation.
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      // This separate SVG sits below both photographs, so digits never cover a face.
      if (binaryRef.current && now - lastBit > 45) {
        for (let i = 0; i < 3; i++) {
          const node = document.createElementNS("http://www.w3.org/2000/svg", "text");
          const x = point.x + (Math.random() - 0.5) * 220;
          const y = point.y + (Math.random() - 0.5) * 130;
          node.textContent = Math.random() > 0.5 ? "1" : "0";
          node.setAttribute("x", String(x));
          node.setAttribute("y", String(y));
          node.setAttribute("opacity", "0");
          binaryRef.current.appendChild(node);
          bits.push({ node, born: now, x, y, drift: (Math.random() - 0.5) * 90 });
          if (bits.length > 48) bits.shift()?.node.remove();
        }
        lastBit = now;
      }
      const start = previous ?? point;
      const distance = Math.hypot(point.x - start.x, point.y - start.y);
      if (event.pointerType === "touch" || distance < 14) {
        // A slow hover still opens a round window into the second portrait.
        paint(`M ${start.x} ${start.y} L ${point.x + .01} ${point.y}`, event.pointerType === "touch" ? 545 : 270, now);
      }
      if (!previous || now - lastStamp > 180) samples = [];
      samples.push({x: point.x, y: point.y, born: now, width: 88 + Math.min(65,distance * .44)});
      if (samples.length > 54) samples.shift();
      if (!frame) frame = requestAnimationFrame(tick);
      previous = point;
      lastStamp = now;
    };
    // Expand a tap from its contact point, then let the existing trail fade it.
    const tap = (event: PointerEvent) => {
      previous = null;
      if (event.pointerType !== "touch" || host.dataset.revealReady !== "true") return;
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      paint(`M ${point.x} ${point.y} h0.01`, 3400, performance.now());
      const node = strokes[strokes.length - 1].node;
      node.animate([{ strokeWidth: "480px" }, { strokeWidth: "3400px" }], {
        duration: 450, easing: "cubic-bezier(.25,.75,.25,1)",
      });
    };
    const leave = () => { previous = null; };
    const visibility = () => {
      host.dataset.active = String(!document.hidden);
      if (document.hidden) clear();
    };
    const observer = new IntersectionObserver(([entry]) => {
      host.dataset.visible = String(entry.isIntersecting);
      if (!entry.isIntersecting) clear();
    });
    observer.observe(host);
    sync();
    visibility();
    section?.addEventListener("pointermove", follow, { passive: true });
    section?.addEventListener("pointerleave", resetPosition);
    host.addEventListener("pointerdown", move, { passive: true });
    host.addEventListener("pointercancel", leave);
    host.addEventListener("pointerup", tap);
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave);
    motion.addEventListener("change", sync);
    pointer.addEventListener("change", sync);
    compact.addEventListener("change", sync);
    document.addEventListener("visibilitychange", visibility);

    return () => {

      clear();
      section?.removeEventListener("pointermove", follow);
      section?.removeEventListener("pointerleave", resetPosition);
      observer.disconnect();
      host.removeEventListener("pointerdown", move);
      host.removeEventListener("pointercancel", leave);
      host.removeEventListener("pointerup", tap);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      motion.removeEventListener("change", sync);
      pointer.removeEventListener("change", sync);
      compact.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  return (
    <div ref={hostRef} className="hero-portrait" data-cursor-brush data-no-scan data-reveal-ready={!!revealSrc && revealLoaded && mainLoaded}>
      <svg className="hero-contours" viewBox="0 0 1080 1440" fill="none" aria-hidden="true">
        <g className="hero-contours-outer">
          <path d="M 520 70 C 900 -40 1080 380 970 620 S 1170 1040 860 1300 S 80 1320 110 1000 S -80 410 220 180 S 410 110 520 70 Z" />
          <path d="M 520 140 C 840 70 1010 400 910 630 S 1080 1010 820 1220 S 160 1260 180 1000 S 20 450 280 260 S 430 180 520 140 Z" />
        </g>
        <g className="hero-contours-inner">
          <path d="M 550 240 C 830 180 940 470 840 670 S 990 990 750 1150 S 260 1180 270 940 S 150 480 350 340 S 460 270 550 240 Z" />
          <path className="hero-contour-tracer" d="M 520 70 C 900 -40 1080 380 970 620 S 1170 1040 860 1300 S 80 1320 110 1000 S -80 410 220 180 S 410 110 520 70 Z" pathLength="100" />
        </g>
      </svg>
      <div className="hero-portrait-aura" aria-hidden="true" />
      <div className="hero-silhouette hero-silhouette-one" aria-hidden="true" />
      <div className="hero-silhouette hero-silhouette-two" aria-hidden="true" />
      <svg className="hero-binary-trail" viewBox="0 0 1080 1440" aria-hidden="true">
        <path className="portrait-trace" fill="#c2f7ff" opacity=".24" />
        <g ref={binaryRef} />
      </svg>
      <img
        src={MAIN_IMAGE}
        srcSet={`/img/hero-blue-shirt-500.webp 500w, ${MAIN_IMAGE} 940w`}
        sizes="(max-width: 800px) min(66vw, 364px), min(36vw, 615px)"
        onLoad={event => setPortraitSrc(event.currentTarget.currentSrc)}
        width={1080}
        height={1440}
        alt="Arsh Chatrath speaking at a microphone"
        className="hero-portrait-base block w-full h-auto"
        fetchPriority="high"
        decoding="async"
        draggable={false}
      />
      <svg ref={svgRef} className="hero-portrait-reveal" viewBox="0 0 1080 1440" aria-hidden="true">
        <defs>
          <filter id={`${id}-mono`} colorInterpolationFilters="sRGB">
            <feColorMatrix values=".284 .954 .096 0 -.097
                                    .284 .954 .096 0 -.097
                                    .284 .954 .096 0 -.097
                                    0 0 0 1 0" />
          </filter>
          <g id={`${id}-strokes`} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
            <path className="portrait-swash" fill="currentColor" stroke="none" />
            <g ref={trailRef} />
          </g>
          {/* Animate both mask instances directly. A transform on the source in
              defs does not reliably repaint the cloned paths in Chromium. */}
          <path id={`${id}-wave`} d="M-40 110 Q270 -90 550 45 T1120 -80 V1580 Q760 1410 490 1530 T-40 1550Z" />
          <mask id={`${id}-trail`} maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1440" style={{ maskType: "luminance" }}>
            <use href={`#${id}-strokes`} color="white" />
            <use href={`#${id}-wave`} className="hero-idle-reveal" fill="white" />
          </mask>
          <mask id={`${id}-base`} maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1440" style={{ maskType: "luminance" }}>
            <rect width="1080" height="1440" fill="white" />
            <use href={`#${id}-strokes`} color="black" />
            <use href={`#${id}-wave`} className="hero-idle-reveal" fill="black" />
          </mask>
        </defs>
        {/* Both portraits fill the same frame and share its bottom crop. */}
        <image filter={`url(#${id}-mono)`} href={portraitSrc} x="43.2" y="-48" width="993.6" height="1488" preserveAspectRatio="xMidYMin slice" mask={`url(#${id}-base)`} onLoad={() => setMainLoaded(true)} />
        <image href={revealSrc} onLoad={() => setRevealLoaded(true)} width="1080" height="1440" preserveAspectRatio="xMidYMin slice" mask={`url(#${id}-trail)`} />
      </svg>
      <span className="hero-reveal-hint" aria-hidden="true"><span /><span className="portrait-desktop">Hover to discover</span><span className="portrait-touch">Tap to discover</span></span>
    </div>
  );
}
