import { useEffect, useRef, useState } from "react";
import SplashPhoto from "./SplashPhoto";
// Each circle is a hand-inked watercolour disc painted with p5.brush and
// baked to a transparent image (public/img/venn-ink-*.webp). The PNG's circle
// (r 330 of 800 px) maps to the diagram's r 118, so it spans 286 units.
const INK = 286;
const CIRCLES = [
  { n: 1, cx: 155, cy: 150 },
  { n: 2, cx: 265, cy: 150 },
  { n: 3, cx: 210, cy: 238 },
];

export default function XFactorSection() {
  const section = useRef<HTMLElement>(null);
  const [loadInk, setLoadInk] = useState(false);

  // SVG <image> has no native lazy loading. Leave the geometry in place
  // for ScrollTrigger, and fetch the washes as the reader approaches.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setLoadInk(true);
      observer.disconnect();
    }, { rootMargin: "1800px 0px" });
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);

  return (
      <section ref={section} id="xfactor" className="venn-section section-pad overflow-hidden">
        <div className="xf-grid max-w-7xl mx-auto">

          <div className="xf-head">
            <p className="font-mono text-xs tracking-[0.3em] uppercase text-[#00B4D8] mb-3 fade-up">What sets me apart</p>
            <div className="reveal-wrap overflow-hidden">
              <h2 className="reveal-heading" style={{ fontFamily: "var(--ff-display)", fontWeight: 700, fontSize: "clamp(2rem, 4.5vw, 4rem)" }}>
                The X-Factor
              </h2>
            </div>
            <p className="text-[#f5f0e8]/55 mt-3 text-sm tracking-wider fade-up" style={{ fontFamily: "var(--ff-body)" }}>
              I sit at the intersection of three rare skillsets
            </p>
          </div>

            {/* Venn diagram, under the header */}
            <div className="xf-venn flex justify-center items-center">
              <svg viewBox="0 0 420 400" className="venn-svg w-full max-w-md" role="img" aria-label="My work combines technical skills, product thinking and leadership." style={{ overflow: "visible" }}>
                {CIRCLES.map(({ n, cx, cy }) => (
                  <g key={n} className={`venn-g venn-g${n}`}>
                    <image
                      className={`venn-c${n} venn-ink`}
                      href={loadInk ? `/img/venn-ink-${n}.webp` : undefined}
                      x={cx - INK / 2} y={cy - INK / 2} width={INK} height={INK}
                    />
                  </g>
                ))}

                {/* the one quiet mark where all three meet */}
                <circle cx="210" cy="183" r="2.5" fill="#141414" />
                <text className="venn-x" x="210" y="172" textAnchor="middle"
                  fill="#141414" fontSize="8.5" letterSpacing="3" style={{ fontFamily: "var(--ff-mono)" }}>
                  X-FACTOR
                </text>

                {/* Circle labels, clear of the washes, each with a guide to its
                    circle and a paper halo so the ink reads over anything */}
                {[
                  { t: "TECHNICAL", x: 0, y: 30, anchor: "start", g: [52, 40, 80, 68] },
                  { t: "PRODUCT", x: 420, y: 30, anchor: "end", g: [368, 40, 340, 68] },
                  { t: "LEADERSHIP", x: 210, y: 396, anchor: "middle", g: [210, 382, 210, 360] },
                ].map(({ t, x, y, anchor, g }) => (
                  <g key={t}>
                    <text x={x} y={y} textAnchor={anchor as "start" | "end" | "middle"}
                      fill="#141414" fontSize="13" fontWeight="700" letterSpacing="3"
                      stroke="#f1ece2" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke"
                      className="venn-label" style={{ cursor: "default", fontFamily: "var(--ff-body)" }}>{t}</text>
                    <line x1={g[0]} y1={g[1]} x2={g[2]} y2={g[3]} stroke="#141414" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 3" className="venn-guide" />
                  </g>
                ))}

                {/* Arrow from centroid → photo (centroid ≈ average of 3 circle centers) */}
                <defs>
                  <marker id="venn-ah" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                    <polygon points="0 0, 10 3.5, 0 7" fill="#141414" />
                  </marker>
                </defs>
                <line
                  className="venn-arrow"
                  x1="215" y1="179" x2="520" y2="179"
                  stroke="#141414" strokeWidth="1"
                  strokeLinecap="round"
                  markerEnd="url(#venn-ah)"
                />
              </svg>
            </div>

              {/* Photo, up beside the header */}
              <div className="xf-photo relative">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(18rem,120%)] aspect-square rounded-full pointer-events-none"
                  style={{ background: "radial-gradient(circle, rgba(0,180,216,0.10) 0%, transparent 70%)" }} />
                <SplashPhoto
                  src="/img/venn-halftone.webp" width={1024} height={1536}
                  alt="Arsh Chatrath"
                  className="clip-reveal w-full h-auto object-contain relative z-10 venn-photo"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              {/* 3 trait cards, under the photo */}
              <div className="xf-cards grid grid-cols-3 gap-3 w-full max-w-sm">
                {[
                  { label: "Technical", color: "#00B4D8", desc: "Full-stack + systems thinking" },
                  { label: "Product",   color: "rgba(200,200,215,0.85)", desc: "User-first, data-driven" },
                  { label: "Leader",    color: "rgba(0,180,216,0.75)", desc: "Aligns teams, ships fast" },
                ].map(({ label, color, desc }) => (
                  <div key={label} className="xf-card border border-white/8 rounded p-2.5 lg:p-3 bg-white/[0.03]">
                    <div className="font-mono text-xs uppercase tracking-normal lg:tracking-widest mb-1" style={{ color }}>{label}</div>
                    <div className="text-[#f5f0e8]/50 text-xs leading-snug" style={{ fontFamily: "var(--ff-body)" }}>{desc}</div>
                  </div>
                ))}
              </div>
        </div>
      </section>
  );
}
