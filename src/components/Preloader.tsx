import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { EASE, prefersReducedMotion } from "@/lib/motion";
import { fieldState } from "@/gl/fieldState";
import { NAME_GLYPHS, NAME_UPM } from "./nameGlyphs";

/**
 * The opening: a laser show engraves the name.
 *
 *  1. Emitters light up along the top of a black screen and fan their beams
 *     down onto the name, laid out in the middle of the screen.
 *  2. One laser per letter, all at once: each tip slowly works its way round
 *     its own letter's outline (hot trail behind it, sparks off it), so the
 *     whole name is cut in about two seconds.
 *  3. The beams fade out.
 *  4. The name glides from the centre to its place in the hero, the black
 *     lifts, and the real name is already sitting inside the outline (the
 *     outlines are built on the real letters' measured positions), so the
 *     hand-off has no jump.
 *
 * Letter shapes are the font's real outlines (nameGlyphs.ts). A hint says how
 * to skip; any click, key or scroll fast-forwards. Repeat visits and reduced
 * motion skip it entirely.
 *
 * Rules carried over from the earlier glitch fixes:
 *  - start states are applied before the first paint (layout effect)
 *  - the sequence runs once per mount; callbacks are read through a ref
 */

const LOCK_S = 0.3; // beams reach down to the letters
const CUT_S = 1.48; // how long each laser takes round its letter
const STAGGER_S = 0.032; // lasers start one after another, left to right
const HOT_UNITS = 150; // glowing stretch behind each tip, font units

export default function Preloader({
  onReveal,
  onDone,
  replay = false,
}: {
  /** `engraved`: the name is already on screen, so the hero shouldn't animate it in again */
  onReveal: (engraved: boolean) => void;
  onDone: () => void;
  replay?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);

  const cb = useRef({ onReveal, onDone });
  useLayoutEffect(() => {
    cb.current = { onReveal, onDone };
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !svg || !canvas || !ctx) return;

    document.body.style.overflow = "hidden";
    let revealed = false;
    let finished = false;
    let engraved = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      cb.current.onReveal(engraved);
    };
    const release = () => {
      if (finished) return;
      finished = true;
      reveal();
      document.body.style.overflow = "";
      fieldState.intensity = 1;
      fieldState.introDone = true;
      try {
        sessionStorage.setItem("intro-seen", "1");
      } catch {
        /* ignore */
      }
      cb.current.onDone();
    };

    let seen = false;
    try {
      seen = sessionStorage.getItem("intro-seen") === "1";
    } catch {
      /* storage blocked: just play it */
    }
    if (prefersReducedMotion() || (seen && !replay)) {
      gsap.set(root, { autoAlpha: 0 });
      release();
      return;
    }

    fieldState.introDone = false;
    fieldState.intensity = 0.25;
    let disposed = false;
    let tl: gsap.core.Timeline | null = null;
    let raf = 0;
    const made: Element[] = [];

    // Fast-forward on any sign of impatience.
    let skipRequested = false;
    const hurry = () => {
      skipRequested = true;
      tl?.timeScale(6);
    };
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, hurry, { passive: true }));

    const start = () => {
      if (disposed) return;
      const chars = [...document.querySelectorAll<HTMLElement>(".hero-char")];
      if (!chars.length) {
        tl = gsap.timeline({ onComplete: release }).to(root, { autoAlpha: 0, duration: 0.3 });
        return;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // On tall phones, engrave the upper half of the poster while the
      // portrait develops below it. Replay retains the full-screen cut.
      const stamp = document.querySelector<HTMLElement>(".hero-stamp");
      const split = !replay && vw <= 1050 && vh >= vw && !!stamp;
      const edge = split
        ? stamp.getBoundingClientRect().top - stamp.offsetHeight * .11 - vh * .034
        : vh;
      const centerY = edge / 2;
      svg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // ── Build the outlines on the real letters' final positions ────────────
      // Each letter's box's left edge is its glyph origin; a zero-size probe
      // on the line gives the exact baseline.
      const probes = new Map<Element, HTMLSpanElement>();
      chars.forEach(({ parentElement: line }) => {
        if (!line || probes.has(line)) return;
        const probe = document.createElement("span");
        probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
        line.appendChild(probe);
        probes.set(line, probe);
      });
      // Read all letter boxes together before adding any SVG paths.
      const scale = parseFloat(getComputedStyle(chars[0]).fontSize) / NAME_UPM;
      const boxes = chars.map(el => el.getBoundingClientRect());
      const baselines = new Map<Element, number>();
      probes.forEach((probe, line) => baselines.set(line, probe.getBoundingClientRect().top));
      probes.forEach(probe => probe.remove());

      const NS = "http://www.w3.org/2000/svg";
      const stage = document.createElementNS(NS, "g"); // moves the whole name
      made.push(stage);
      type Glyph = { cut: SVGPathElement; glow: SVGPathElement; hot: SVGPathElement; len: number; x: number; y: number };
      const glyphs: Glyph[] = [];
      const box = { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity };
      chars.forEach((el, i) => {
        const d = NAME_GLYPHS[el.textContent ?? ""];
        if (!d || !el.parentElement) return;
        const rect = boxes[i];
        box.l = Math.min(box.l, rect.left);
        box.t = Math.min(box.t, rect.top);
        box.r = Math.max(box.r, rect.right);
        box.b = Math.max(box.b, rect.bottom);
        const x = rect.left;
        const y = baselines.get(el.parentElement)!;
        const g = document.createElementNS(NS, "g");
        g.setAttribute("transform", `translate(${x} ${y}) scale(${scale} ${-scale})`);
        const cut = document.createElementNS(NS, "path");
        const glow = document.createElementNS(NS, "path");
        const hot = document.createElementNS(NS, "path");
        [cut, glow, hot].forEach((p) => p.setAttribute("d", d));
        cut.setAttribute("class", "pl-cut");
        glow.setAttribute("class", "pl-glow");
        hot.setAttribute("class", "pl-hot");
        // widths in screen px, converted to the letters' units
        cut.setAttribute("stroke-width", `${1.2 / scale}`);
        glow.setAttribute("stroke-width", `${6 / scale}`);
        hot.setAttribute("stroke-width", `${2.2 / scale}`);
        g.append(glow, cut, hot);
        stage.appendChild(g);
        glyphs.push({ cut, glow, hot, len: 0, x, y });
      });
      svg.appendChild(stage);
      glyphs.forEach(g => { g.len = g.cut.getTotalLength(); });
      glyphs.forEach(({ cut, glow, hot, len }) => {
        cut.style.strokeDasharray = glow.style.strokeDasharray = `${len}`;
        cut.style.strokeDashoffset = glow.style.strokeDashoffset = `${len}`;
        hot.style.strokeDasharray = `${HOT_UNITS} ${len + HOT_UNITS}`;
        hot.style.strokeDashoffset = `${HOT_UNITS}`;
      });

      // ── The stage: centred (and a touch larger) while it's cut ─────────────
      // k = 1 centred, k = 0 at its place in the hero.
      const cx = (box.l + box.r) / 2;
      const cy = (box.t + box.b) / 2;
      const big = Math.min(1.2, (vw * 0.86) / (box.r - box.l));
      const stagePos = { k: 1 };
      const toScreen = (x: number, y: number) => {
        const k = stagePos.k;
        const s = 1 + (big - 1) * k;
        return { x: cx + (vw / 2 - cx) * k + (x - cx) * s, y: cy + (centerY - cy) * k + (y - cy) * s };
      };
      const placeStage = () => {
        const k = stagePos.k;
        const s = 1 + (big - 1) * k;
        stage.setAttribute(
          "transform",
          `translate(${cx + (vw / 2 - cx) * k} ${cy + (centerY - cy) * k}) scale(${s}) translate(${-cx} ${-cy})`,
        );
      };
      placeStage();

      // ── The lasers ─────────────────────────────────────────────────────────
      // A few emitters along the top; each letter takes the nearest one, so
      // the beams fan down onto the name.
      const emitterCount = vw < 700 ? 3 : 5;
      const emitters = Array.from({ length: emitterCount }, (_, i) => ({ x: ((i + 0.5) / emitterCount) * vw, y: 4 }));
      const lasers = glyphs.map((g) => {
        const p = g.cut.getPointAtLength(0);
        const s = toScreen(g.x + p.x * scale, g.y - p.y * scale);
        const e = emitters.reduce((a, b) => (Math.abs(b.x - s.x) < Math.abs(a.x - s.x) ? b : a));
        return { e, x: s.x, y: s.y, cutting: false, done: false, t: 0 };
      });
      const beams = { reach: 0, on: 1 };

      type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number };
      const sparks: Spark[] = [];

      const engrave = (i: number) => {
        const g = glyphs[i];
        const L = lasers[i];
        const local = g.len * L.t;
        g.cut.style.strokeDashoffset = g.glow.style.strokeDashoffset = `${g.len - local}`;
        g.hot.style.strokeDashoffset = `${HOT_UNITS - local}`;
        const p = g.cut.getPointAtLength(local);
        const s = toScreen(g.x + p.x * scale, g.y - p.y * scale);
        L.x = s.x;
        L.y = s.y;
        L.cutting = L.t > 0 && L.t < 1;
        if (L.t >= 1 && !L.done) {
          L.done = true;
          g.hot.style.opacity = "0";
        }
      };

      // Velocities are expressed per 60 Hz frame. Integrate elapsed time so
      // particles follow the same arc on both 60 Hz and high refresh displays.
      let lastDraw = performance.now();
      const draw = (now: number) => {
        const dt = Math.max(0, Math.min(3, (now - lastDraw) * 0.06));
        lastDraw = now;
        raf = requestAnimationFrame(draw);
        ctx.clearRect(0, 0, vw, vh);
        const on = beams.on * beams.reach;
        if (on > 0.01) {
          // emitters: a small plain dot each, no glow
          ctx.fillStyle = `rgba(20, 20, 20, ${0.9 * on})`;
          for (const e of emitters) {
            ctx.beginPath();
            ctx.arc(e.x, e.y, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
          for (const L of lasers) {
            // beams reach down from the emitter to the tip
            const tx = L.e.x + (L.x - L.e.x) * beams.reach;
            const ty = L.e.y + (L.y - L.e.y) * beams.reach;
            const beam = ctx.createLinearGradient(L.e.x, L.e.y, tx, ty);
            beam.addColorStop(0, `rgba(20, 20, 20, ${0.05 * on})`);
            beam.addColorStop(1, `rgba(0, 120, 145, ${0.55 * on})`);
            ctx.strokeStyle = beam;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(L.e.x, L.e.y);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            if (L.done) continue;
            // the tip
            const r = L.cutting ? 11 : 7;
            const glow = ctx.createRadialGradient(tx, ty, 0, tx, ty, r);
            glow.addColorStop(0, `rgba(20, 20, 20, ${0.95 * on})`);
            glow.addColorStop(0.3, `rgba(0, 180, 216, ${0.55 * on})`);
            glow.addColorStop(1, "rgba(0, 180, 216, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(tx, ty, r, 0, Math.PI * 2);
            ctx.fill();
            if (L.cutting && Math.random() < Math.min(1, 0.7 * dt)) {
              sparks.push({ x: tx, y: ty, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 2.8 - 0.3, life: 0, max: 12 + Math.random() * 16 });
            }
          }
        }
        // sparks: short streaks that arc down and fade (drawn in 3 alpha
        // bands, one stroke each, so hundreds of them stay cheap)
        const bands: Path2D[] = [new Path2D(), new Path2D(), new Path2D()];
        for (let s = sparks.length - 1; s >= 0; s--) {
          const k = sparks[s];
          k.life += dt;
          if (k.life > k.max) {
            sparks.splice(s, 1);
            continue;
          }
          k.x += k.vx * dt;
          k.y += k.vy * dt + 0.1 * dt * dt;
          k.vy += 0.2 * dt;
          const band = bands[Math.min(2, Math.floor((k.life / k.max) * 3))];
          band.moveTo(k.x, k.y);
          band.lineTo(k.x - k.vx * 1.5, k.y - k.vy * 1.5);
        }
        ctx.lineWidth = 1;
        [0.85, 0.5, 0.2].forEach((a, i) => {
          ctx.strokeStyle = i ? `rgba(0, 150, 180, ${a})` : `rgba(20, 20, 20, ${a})`;
          ctx.stroke(bands[i]);
        });
        if (beams.on <= 0.01 && !sparks.length) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      };
      raf = requestAnimationFrame(draw);

      const cutAll = () => {
        glyphs.forEach((g, i) => {
          lasers[i].t = 1;
          engrave(i);
        });
        engraved = true;
      };

      // Paper's bottom edge (in % of the screen) rises past the top; a few
      // rounded tongues hang below it so it reads as liquid, not a blind.
      const lift = { k: 0 };
      const tongues = [0.08, 0.21, 0.37, 0.5, 0.64, 0.79, 0.93].map((c, i) => ({
        c, w: 0.035 + (i % 3) * 0.02, len: 14 + ((i * 7) % 5) * 6,
      }));
      const liftPaper = () => {
        const pts: string[] = [];
        for (let s = 48; s >= 0; s--) {
          const x = s / 48;
          let t = 0;
          for (const g of tongues) {
            const u = 1 - ((x - g.c) / g.w) ** 2;
            if (u > 0) t = Math.max(t, g.len * Math.pow(u, 1.5));
          }
          const y = split
            ? edge / vh * 100 - lift.k * 110 + 2.8 * Math.sin(x * 5 + lift.k * 3) + t * lift.k
            : 100 - lift.k * 150 + t + 2.5 * Math.sin(x * 9 + lift.k * 4);
          pts.push(`${(x * 100).toFixed(2)}% ${Math.min(100, y).toFixed(2)}%`);
        }
        bgRef.current!.style.clipPath = `polygon(0 0, 100% 0, ${pts.join(", ")})`;
      };

      const buildEnd = LOCK_S + (glyphs.length - 1) * STAGGER_S + CUT_S;
      tl = gsap.timeline({ onComplete: release });
      // Keep the full engraving on replay. On the first visit, pace it
      // to hand over to the interactive cover in under three seconds.
      const rate = matchMedia("(pointer: coarse)").matches ? 1.58 : 1.43;
      tl.timeScale(skipRequested ? 6 : replay ? 1 : rate);
      if (split) {
        liftPaper();
        stamp.dataset.earlyPortrait = "true";
        if (hintRef.current) hintRef.current.style.color = "#ddd";
        tl.fromTo(stamp, { opacity: 0, yPercent: 10 }, {
          opacity: 1, yPercent: 0, duration: 1.3, ease: "power3.out",
        }, 0);
        tl.fromTo(".cover-disc", { scale: .45 }, { scale: 1, duration: 1.25, ease: "power3.out" }, 0);
        tl.set(".cover-orbit, .hero-reveal-hint", { opacity: 0 }, 0);
      }
      // 1. emitters light and the beams reach down onto the letters
      tl.to(beams, { reach: 1, duration: LOCK_S, ease: "power2.out" }, 0);
      // 2. every letter has its own laser, working slowly round its outline
      lasers.forEach((L, i) => {
        tl!.to(L, { t: 1, duration: CUT_S, ease: "sine.inOut", onUpdate: () => engrave(i) }, LOCK_S + i * STAGGER_S);
      });
      tl.to(hintRef.current, { opacity: 1, duration: 0.5 }, 1)
        .add(cutAll, buildEnd)
        // 3. the beams fade out...
        .to(beams, { on: 0, duration: 0.3, ease: EASE.in }, buildEnd)
        // 4. ...the name glides from the centre to its place in the hero...
        .to(stagePos, { k: 0, duration: 0.81, ease: "power3.inOut", onUpdate: placeStage }, buildEnd + 0.15)
        .to(hintRef.current, { opacity: 0, duration: 0.2 }, buildEnd + 0.15)
        // ...and the page comes up around it, the real name already in place
        .add(reveal, buildEnd + 0.96)
        // the paper lifts off like a liquid curtain, drips trailing behind
        .to(lift, { k: 1, duration: 1.05, ease: "power2.inOut", onUpdate: liftPaper }, buildEnd + 0.96)
        .to({}, { duration: 0.01, onStart: () => { fieldState.intensity = 1; } }, buildEnd + 0.96)
        .to(svg, { opacity: 0, duration: 0.45, ease: EASE.in }, buildEnd + 1.0)
        .set(root, { autoAlpha: 0 });
    };

    // Measure only once the headline font is in, or the outline would be
    // placed against the fallback font's letters.
    const fontReady = document.fonts?.load
      ? Promise.race([
          document.fonts.load(`100px "Bricolage Grotesque"`),
          new Promise((r) => setTimeout(r, 1500)),
        ])
      : Promise.resolve();
    fontReady.then(start, start);

    return () => {
      disposed = true;
      fieldState.introDone = true;
      fieldState.intensity = 1;
      tl?.kill();
      cancelAnimationFrame(raf);
      events.forEach((e) => window.removeEventListener(e, hurry));
      document.body.style.overflow = "";
      made.forEach((g) => g.remove());
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="pointer-events-none fixed inset-0 z-[99999]"
      role="status"
      aria-label="Loading"
    >
      <div
        ref={bgRef}
        className="absolute inset-0 bg-[#f1ece2]"
        style={{ backgroundImage: "radial-gradient(rgba(20,20,20,0.07) 0.9px, transparent 1.2px)", backgroundSize: "7px 7px" }}
      />
      <svg ref={svgRef} aria-hidden="true" className="absolute inset-0 h-full w-full" fill="none" />
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <p
        ref={hintRef}
        aria-hidden="true"
        className="absolute inset-x-0 bottom-8 text-center font-mono text-xs uppercase tracking-[0.25em] text-[#141414]/50 opacity-0"
      >
        {typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches ? "Tap to skip" : "Press any key to skip"}
      </p>
    </div>
  );
}
