import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HERO_NAME, HERO_TAGLINE } from "./content";

gsap.registerPlugin(ScrollTrigger);

/**
 * A conference lanyard hanging from the top of the Hire Me section. Drag the
 * badge and the strap follows; let go and it swings back on a spring. Shown
 * only where there is room for it (see .lanyard in portfolio.css).
 */
const W = 220;            // box the strap and badge live in
const CX = W / 2;         // strap anchor x
const STRAP = 64;         // resting strap length
const REACH = 300;        // how far the badge can be pulled from rest

export default function LanyardBadge({ reduceMotion }: { reduceMotion: boolean }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const strapRef = useRef<SVGPathElement>(null);
  const seamRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const card = cardRef.current, strap = strapRef.current, seam = seamRef.current;
    if (!card || !strap || !seam) return;

    const s = { x: 0, y: reduceMotion ? 0 : -(STRAP + 320) };
    const render = () => {
      const rot = gsap.utils.clamp(-28, 28, s.x * 0.09);
      card.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${rot}deg)`;
      // strap: anchor -> clip at the badge's top, bowing a little toward the pull
      const ex = CX + s.x, ey = STRAP + s.y;
      const d = `M ${CX} 0 Q ${CX + s.x * 0.15} ${ey * 0.55} ${ex} ${ey}`;
      strap.setAttribute("d", d);
      seam.setAttribute("d", d);
    };
    render();

    const settle = () =>
      gsap.to(s, { x: 0, y: 0, duration: reduceMotion ? 0 : 1.8, ease: "elastic.out(1, 0.32)", overwrite: true, onUpdate: render });

    let st: ScrollTrigger | undefined;
    if (!reduceMotion) {
      st = ScrollTrigger.create({ trigger: ".hire-section", start: "top 65%", once: true, onEnter: settle });
    }

    // Drag starts only after the pointer travels a few px, so a plain click on
    // the email link still reaches the link.
    let down: { px: number; py: number; x: number; y: number; id: number } | null = null;
    let dragging = false;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      gsap.killTweensOf(s);
      down = { px: e.clientX, py: e.clientY, x: s.x, y: s.y, id: e.pointerId };
      dragging = false;
    };
    const onMove = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      let dx = e.clientX - down.px, dy = e.clientY - down.py;
      if (!dragging) {
        if (Math.hypot(dx, dy) < 5) return;
        dragging = true;
        card.setPointerCapture(e.pointerId);
        card.classList.add("is-dragging");
      }
      let x = down.x + dx, y = down.y + dy;
      const len = Math.hypot(x, y);
      if (len > REACH) { x *= REACH / len; y *= REACH / len; } // the strap only stretches so far
      s.x = x; s.y = Math.max(-STRAP + 8, y);
      render();
    };
    const onUp = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      down = null;
      if (dragging) {
        card.classList.remove("is-dragging");
        settle();
      }
    };
    // a drag that ends on the link must not also open it
    const onClick = (e: MouseEvent) => { if (dragging) { e.preventDefault(); dragging = false; } };

    card.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    card.addEventListener("click", onClick, true);
    return () => {
      st?.kill();
      gsap.killTweensOf(s);
      card.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      card.removeEventListener("click", onClick, true);
    };
  }, [reduceMotion]);

  return (
    <div className="lanyard" style={{ width: W }}>
      <svg aria-hidden="true" className="absolute left-0 top-0 overflow-visible" width={W} height={1}>
        <path ref={strapRef} fill="none" stroke="#00B4D8" strokeWidth="13" strokeLinecap="round" />
        <path ref={seamRef} fill="none" stroke="#0a0a0a" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="5 5" />
      </svg>

      <div
        ref={cardRef}
        role="group"
        aria-label="Contact badge"
        data-cursor="DRAG"
        className="lanyard-card"
        style={{ top: STRAP, left: CX - 96 }}
      >
        <span aria-hidden="true" className="lanyard-clip" />
        <span aria-hidden="true" className="lanyard-slot" />
        <p className="lanyard-head font-mono text-[10px] tracking-[0.3em] text-[#0a0a0a]/60">ALL ACCESS</p>
        <div className="px-4 pb-4 pt-3">
          <p className="lanyard-name">{HERO_NAME}</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#0a0a0a]/65">{HERO_TAGLINE}</p>
          <dl className="mt-3 flex flex-col gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em]">
            <div className="flex justify-between gap-2"><dt className="text-[#0a0a0a]/50">Base</dt><dd>Patiala</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[#0a0a0a]/50">Open to</dt><dd>Internships</dd></div>
          </dl>
          <a
            href="mailto:achatrath_be23@thapar.edu"
            draggable={false}
            className="mt-3 block whitespace-nowrap tracking-[-0.02em] border-t border-[#0a0a0a]/15 pt-2 font-mono text-[10px] leading-snug text-[#00627a] hover:underline"
          >
            achatrath_be23@thapar.edu
          </a>
          <span aria-hidden="true" className="lanyard-code" />
        </div>
      </div>
    </div>
  );
}
