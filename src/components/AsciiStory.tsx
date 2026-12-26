import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * The story scene: the questions turn into the lessons.
 *
 * Both panels sit in one frame that holds still (CSS sticky) while you scroll.
 * A wall of ASCII characters spreads out from the thinking monkey until it
 * covers the whole screen, "then it clicked" decodes in the middle, the panels swap
 * underneath, and the wall pulls back into the realising monkey, leaving the
 * lessons behind.
 *
 * The wall is a canvas of character cells. Each cell has a fixed threshold
 * (its distance from the monkey, plus a little noise for a ragged edge), so a
 * frame only compares numbers and repaints the cells whose state changed.
 *
 * Reduced motion, or a screen too short to hold a panel: the panels just
 * stack in the page with a still "then it clicked" between them.
 */

const NOISE = "!<>-_/[]{}=+*^?#01\\";
const CLICK = "then it clicked";

// The scene's scroll, as fractions of its length.
const COVER = [0.1, 0.44] as const; // the wall spreads from the first monkey
const PEAK = 0.5; // panels swap under the full wall
const UNCOVER = [0.56, 0.9] as const; // the wall pulls back into the second monkey
const PHRASE = [0.42, 0.47, 0.53, 0.58] as const; // fade in, hold, fade out
const BAND = 0.06; // how far behind the moving edge cells stay bright

const BG = "#070707";
const FRONT = "#c9f6ff";
const INKS = ["rgba(0,180,216,0.2)", "rgba(0,180,216,0.38)", "rgba(0,180,216,0.6)", "rgba(0,180,216,0.85)"];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

type Wall = {
  cols: number;
  rows: number;
  cw: number;
  ch: number;
  t1: Float32Array; // cover threshold
  t2: Float32Array; // uncover threshold
  st: Uint8Array; // 0 clear, 1 covered, 2 covered and bright (near the edge)
  glyph: Uint8Array;
  ink: Uint8Array;
};

export default function AsciiStory({ first, second }: { first: ReactNode; second: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const aRef = useRef<HTMLDivElement>(null);
  const bRef = useRef<HTMLDivElement>(null);
  const clickRef = useRef<HTMLParagraphElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pinned, setPinned] = useState(() => !prefersReducedMotion());

  // Hold the scene only if both panels fit the screen. Measured in the held
  // layout before paint, again once fonts are in, and when the width changes
  // (a height-only resize is the phone toolbar sliding, which svh ignores).
  useLayoutEffect(() => {
    const root = rootRef.current;
    const frame = frameRef.current;
    if (!root || !frame) return;
    let was: boolean | null = null;
    let disposed = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const decide = () => {
      if (disposed) return;
      let fits = !reduced.matches;
      if (fits) {
        root.classList.add("story--pinned");
        fits = [aRef.current, bRef.current].every((p) => !!p && p.scrollHeight <= frame.clientHeight + 1);
      }
      root.classList.toggle("story--pinned", fits);
      // Dropping to the stacked layout changes the page height under every
      // other trigger. (Going the other way, the scene's effect refreshes.)
      if (was === true && !fits) ScrollTrigger.refresh();
      was = fits;
      setPinned(fits);
    };
    decide();
    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const touch = matchMedia("(pointer: coarse)");
    const onResize = () => {
      if (window.innerWidth === lastW && (touch.matches || lastH === window.innerHeight)) return;
      lastW = window.innerWidth;
      lastH = window.innerHeight;
      decide();
    };
    window.addEventListener("resize", onResize);
    reduced.addEventListener("change", decide);
    document.fonts?.ready.then(decide);
    return () => {
      disposed = true;
      reduced.removeEventListener("change", decide);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (!pinned) return;
    const root = rootRef.current;
    const frame = frameRef.current;
    const a = aRef.current;
    const b = bRef.current;
    const click = clickRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !frame || !a || !b || !click || !canvas || !ctx) return;

    let wall: Wall | null = null;
    let progress = 0;
    let phraseText = "";
    let firstVisible: boolean | undefined;

    const paint = (i: number, s: number) => {
      if (!wall) return;
      const { cols, cw, ch } = wall;
      const x = (i % cols) * cw;
      const y = ((i / cols) | 0) * ch;
      if (s === 0) {
        ctx.clearRect(x, y, cw, ch);
        return;
      }
      ctx.fillStyle = BG;
      ctx.fillRect(x, y, cw, ch);
      ctx.fillStyle = s === 2 ? FRONT : INKS[wall.ink[i]];
      ctx.fillText(NOISE[wall.glyph[i]], x, y + ch / 2);
    };

    const render = (p: number) => {
      progress = p;
      const before = p < PEAK;
      if (firstVisible !== before) {
        firstVisible = before;
        // Opacity alone lets the second illustration steal the first one's taps.
        a.style.opacity = before ? "1" : "0";
        b.style.opacity = before ? "0" : "1";
        a.style.pointerEvents = before ? "" : "none";
        b.style.pointerEvents = before ? "none" : "";
      }

      // "then it clicked": decodes letter by letter as it fades in
      const [i0, i1, o0, o1] = PHRASE;
      const vis = p < i0 || p > o1 ? 0 : p < i1 ? (p - i0) / (i1 - i0) : p > o0 ? 1 - (p - o0) / (o1 - o0) : 1;
      click.style.opacity = vis.toFixed(3);
      const solved = Math.floor(clamp01((p - i0) / (PEAK - i0)) * CLICK.length);
      const text = CLICK.split("")
        .map((c, k) => (k < solved || c === " " ? c : NOISE[(k * 7 + ((p * 300) | 0)) % NOISE.length]))
        .join("");
      if (text !== phraseText) click.textContent = phraseText = text;

      if (!wall) return;
      const c1 = smooth(clamp01((p - COVER[0]) / (COVER[1] - COVER[0])));
      const c2 = smooth(clamp01((p - UNCOVER[0]) / (UNCOVER[1] - UNCOVER[0])));
      const { t1, t2, st } = wall;
      for (let i = 0; i < st.length; i++) {
        let s = 0;
        if (c1 > t1[i] && c2 <= t2[i]) s = c1 - t1[i] < BAND || t2[i] - c2 < BAND ? 2 : 1;
        if (s !== st[i]) {
          st[i] = s;
          paint(i, s);
        }
      }
    };

    const build = async () => {
      const w = frame.clientWidth;
      const h = frame.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const fs = (w < 768 ? 11 : 13) * dpr;
      const family = getComputedStyle(document.documentElement).getPropertyValue("--ff-mono").trim() || "monospace";
      await document.fonts?.load(`${fs}px ${family}`).catch(() => undefined);

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.font = `${fs}px ${family}`;
      ctx.textBaseline = "middle";
      // Whole device pixels per cell, so neighbouring cells never leave seams.
      const cw = Math.max(2, Math.round(ctx.measureText("M").width));
      const ch = Math.round(fs * 1.12);
      const cols = Math.ceil(canvas.width / cw);
      const rows = Math.ceil(canvas.height / ch);
      const n = cols * rows;

      // Spread from the thinking monkey; pull back into the realising one.
      const fr = frame.getBoundingClientRect();
      const centre = (panel: HTMLElement) => {
        const art = panel.querySelector("[data-story-origin]")?.getBoundingClientRect();
        return art
          ? { x: (art.left + art.width / 2 - fr.left) * dpr, y: (art.top + art.height / 2 - fr.top) * dpr }
          : { x: canvas.width / 2, y: canvas.height / 2 };
      };
      const A = centre(a);
      const B = centre(b);
      const far = (o: { x: number; y: number }) =>
        Math.max(Math.hypot(o.x, o.y), Math.hypot(canvas.width - o.x, o.y), Math.hypot(o.x, canvas.height - o.y), Math.hypot(canvas.width - o.x, canvas.height - o.y));
      const farA = far(A);
      const farB = far(B);

      const t1 = new Float32Array(n);
      const t2 = new Float32Array(n);
      const glyph = new Uint8Array(n);
      const ink = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const x = (i % cols) * cw + cw / 2;
        const y = ((i / cols) | 0) * ch + ch / 2;
        const dA = Math.hypot(x - A.x, y - A.y) / farA;
        const dB = Math.hypot(x - B.x, y - B.y) / farB;
        // Thresholds stay inside (0, 0.9) and (0.1, 1) so a finished wall has
        // no cells left in the bright band.
        t1[i] = 0.9 * clamp01(dA * 0.85 + Math.random() * 0.15);
        t2[i] = 0.1 + 0.899 * clamp01((1 - dB) * 0.85 + Math.random() * 0.15);
        glyph[i] = (Math.random() * NOISE.length) | 0;
        ink[i] = (Math.random() * INKS.length) | 0;
      }
      wall = { cols, rows, cw, ch, t1, t2, st: new Uint8Array(n), glyph, ink };
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      render(progress);
    };

    // A covered wall that never changes reads as a still image, so a few
    // cells swap glyphs each frame while any of it is up.
    const flicker = () => {
      if (!wall || progress <= COVER[0] || progress >= UNCOVER[1]) return;
      const n = wall.st.length;
      for (let k = (n / 70) | 0; k > 0; k--) {
        const i = (Math.random() * n) | 0;
        if (wall.st[i] !== 1) continue;
        wall.glyph[i] = (Math.random() * NOISE.length) | 0;
        paint(i, 1);
      }
    };
    gsap.ticker.add(flicker);

    const st = ScrollTrigger.create({
      trigger: root,
      // the frame sticks below the nav, so the scene starts there too
      start: () => `top ${parseFloat(getComputedStyle(frame).top) || 0}px`,
      end: "bottom bottom",
      onUpdate: (self) => render(self.progress),
      onRefresh: (self) => render(self.progress),
    });

    // The wall is built when the scene is about a screen and a half away,
    // then rebuilt if the frame changes size.
    let rebuild: gsap.core.Tween | null = null;
    const resized = new ResizeObserver(() => {
      rebuild?.kill();
      rebuild = gsap.delayedCall(0.15, build);
    });
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        resized.observe(frame);
      },
      { rootMargin: "150% 0px" },
    );
    near.observe(root);
    render(st.progress);
    ScrollTrigger.refresh();

    return () => {
      near.disconnect();
      resized.disconnect();
      rebuild?.kill();
      gsap.ticker.remove(flicker);
      st.kill();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      a.style.pointerEvents = b.style.pointerEvents = "";
      a.style.opacity = "";
      b.style.opacity = "";
      click.style.opacity = "";
      click.textContent = CLICK;
    };
  }, [pinned]);

  return (
    <div ref={rootRef} className={pinned ? "story story--pinned" : "story"}>
      <div ref={frameRef} className="story-frame">
        <div ref={aRef} className="story-panel story-a">{first}</div>
        <p ref={clickRef} className="story-click" aria-hidden="true">{CLICK}</p>
        <div ref={bRef} className="story-panel story-b">{second}</div>
        <canvas ref={canvasRef} className="story-curtain" aria-hidden="true" />
      </div>
      {/* Scroll ranges for the nav's chapter readout (positioned in CSS) */}
      <span className="story-mark story-mark-q" aria-hidden="true" />
      <span className="story-mark story-mark-turn" aria-hidden="true" />
      <span className="story-mark story-mark-l" aria-hidden="true" />
    </div>
  );
}
