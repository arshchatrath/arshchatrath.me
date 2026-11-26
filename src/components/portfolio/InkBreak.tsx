import { useEffect, useRef } from "react";
import gsap from "gsap";
import { afterEntrance, deviceTier, prefersReducedMotion } from "@/lib/motion";
import { fieldState } from "@/gl/fieldState";

/**
 * The liquid seams between the black chapters and the paper ones.
 *
 * Rendered the way a video renderer draws a frame: every frame is a pure
 * function of its inputs (the seam's scroll position, the ticker's clock and
 * the scroll speed), with nothing accumulated between frames.
 *
 * - One renderer for every seam: a single hidden WebGL context, compiled once
 *   off the main thread, built only after the opening has played.
 * - One clock: the GSAP ticker that also drives Lenis, so a seam is drawn in
 *   the same frame the page scrolls. There is no per-seam animation loop, so
 *   two loops can never fight over one seam.
 * - Each seam shows a plain 2D canvas that the WebGL result is copied into.
 *   A 2D canvas holds exactly what was last drawn, so the browser can never
 *   present a stale WebGL buffer (that was the flicker).
 *
 * Only paper is painted; the dark side is transparent so the page and the
 * ambient field show through. `to="paper"`: paper wells up from the bottom;
 * `to="ink"`: paper hangs from the top and drips down. Until the renderer is
 * ready, or without WebGL, the seam is a plain paper split.
 */

const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;      // canvas size in px
uniform float uTime;    // ticker clock, seconds
uniform float uP;       // scroll progress through the seam, 0..1
uniform float uVel;     // eased |scroll speed|, 0..1
uniform float uUp;      // 1: paper at the bottom, 0: paper at the top
uniform float uSeed;
uniform float uDpr;

const vec3 PAPER = vec3(0.945, 0.925, 0.886);
const vec3 TEAL  = vec3(0.0, 0.706, 0.847);
const int N = 10;

float hash(float n) { return fract(sin(n * 127.1 + uSeed * 311.7) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float capsule(vec2 p, vec2 a, vec2 b, float r) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }

// height of the liquid surface (distance from the paper end) at x
float surface(float x, float g) {
  float w = 0.06  * sin(x * 1.4 + uTime * 0.45 + uSeed)
          + 0.025 * sin(x * 3.3 - uTime * 0.7)
          + 0.07  * (noise(x * 1.1 + uTime * 0.14) - 0.5);
  return 0.16 + 0.3 * g + w * (0.6 + 0.4 * g) * (1.0 + uVel * 1.5);
}

void main() {
  vec2 px = gl_FragCoord.xy;
  float H = uRes.y;
  float aspect = uRes.x / H;
  float x = px.x / H;                                // band-height units
  float d = uUp > 0.5 ? px.y / H : 1.0 - px.y / H;   // distance from the paper end
  vec2 p = vec2(x, d);
  float g = smoothstep(0.0, 1.0, clamp(uP * 1.25, 0.0, 1.0));

  float e = surface(x, g);
  float s = d - e;

  // drips (tendrils when rising) and the drops that fall from them
  float run = smoothstep(0.05, 0.85, uP);
  for (int i = 0; i < N; i++) {
    float fi = float(i);
    float h1 = hash(fi), h2 = hash(fi + 7.3), h3 = hash(fi + 13.1), h4 = hash(fi + 21.7);
    float cx = (fi + 0.2 + 0.6 * h1) / float(N) * aspect + 0.015 * sin(uTime * 0.6 + fi * 1.7);
    float ce = surface(cx, g);
    float r = (0.03 + 0.05 * h3) * (0.45 + 0.55 * run);
    float len = run * (0.04 + 0.3 * h2 * h2) * (1.0 + 0.8 * uVel) + 0.025 * sin(uTime * 0.7 + fi);
    len = clamp(len, 0.0, 0.9 - ce - r * 1.6);
    vec2 a = vec2(cx, ce - 0.02), b = vec2(cx, ce + len);
    // tapering column, round bead at the tip
    float col = capsule(p, a, b, r * mix(0.8, 0.55, clamp((d - ce) / max(len, 0.001), 0.0, 1.0)));
    float bead = length(p - b) - r * 1.15;
    s = smin(s, smin(col, bead, 0.03), 0.09);
    // a drop that grows at the tip, pinches off and falls, then repeats
    if (h4 > 0.45) {
      float ph = fract(uTime * (0.16 + 0.12 * h1) + h2);
      float dy = ce + len + ph * ph * 0.55;
      float rr = r * 0.8 * (1.0 - 0.6 * ph) * smoothstep(0.0, 0.2, ph) * smoothstep(0.97, 0.75, dy) * run;
      s = smin(s, length(p - vec2(cx, dy)) - rr, 0.06);
    }
  }

  float aa = 1.2 / H;
  float a = smoothstep(aa, -aa, s);

  // halftone fringe: paper dots shrinking away from the edge
  float cell = 7.0 * uDpr;
  vec2 gp = px / cell;
  gp.x += mod(floor(gp.y), 2.0) * 0.5;
  vec2 c = (fract(gp) - 0.5) * cell;
  float fringe = clamp(1.0 - s / 0.07, 0.0, 1.0) * g;
  float rad = cell * 0.42 * fringe * fringe * fringe;
  float dt = smoothstep(rad + 0.8, rad - 0.8, length(c)) * step(0.0, s);
  a = max(a, dt);

  // faint teal glow just outside the liquid
  float glow = s > 0.0 ? 0.32 * exp(-s * H / (6.0 * uDpr)) * g : 0.0;

  vec3 col = PAPER * a + TEAL * glow * (1.0 - a);
  gl_FragColor = vec4(col, a + glow * (1.0 - a));
}
`;

const VERT = /* glsl */ `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

type Seam = {
  wrap: HTMLDivElement;
  cv: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  up: number;
  seed: number;
  visible: boolean;
  drawn: boolean;
};

type Renderer = {
  gl: WebGLRenderingContext;
  canvas: HTMLCanvasElement;
  prog: WebGLProgram;
  ready: () => boolean;
  U: Record<string, WebGLUniformLocation | null> | null;
};

// Low-memory / low-core machines (tier 1): draw at 0.6x and let the canvas
// stretch it, and paint every other tick (~30fps). Both canvases shrink ~6x.
const low = () => deviceTier() === 1;
const DPR = () => (low() ? 0.6 : Math.min(window.devicePixelRatio || 1, 1.5));
let tick = 0;
const seams = new Set<Seam>();
let renderer: Renderer | null = null;
let failed = false;
let building = false;
let cancelBuild = () => {};
let ticking = false;
let lastY = 0;
let speed = 0; // eased |scroll speed|, 0..1, shared by all seams

// "visible" starts half a screen early, so a seam is already liquid (not the
// flat placeholder) by the time it scrolls into view
const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    seams.forEach((s) => { if (s.wrap === e.target) s.visible = e.isIntersecting; });
  });
}, { rootMargin: "50% 0px" });

/** Compiles without blocking: KHR_parallel_shader_compile lets the driver
 *  compile in the background while `ready()` is polled each frame. */
function build() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { failed = true; return; }
  const ext = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
  const sh = (type: number, src: string) => {
    const x = gl.createShader(type)!;
    gl.shaderSource(x, src);
    gl.compileShader(x);
    return x;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  renderer = {
    gl, canvas, prog, U: null,
    ready: () => !ext || gl.getProgramParameter(prog, ext.COMPLETION_STATUS_KHR),
  };
}

/** Finish linking once the background compile is done. False while waiting. */
function link(r: Renderer) {
  if (r.U) return true;
  if (!r.ready()) return false;
  const { gl, prog } = r;
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { failed = true; renderer = null; return false; }
  gl.useProgram(prog);
  const loc = gl.getAttribLocation(prog, "position");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.clearColor(0, 0, 0, 0);
  r.U = Object.fromEntries(
    ["uRes", "uTime", "uP", "uVel", "uUp", "uSeed", "uDpr"].map((n) => [n, gl.getUniformLocation(prog, n)]),
  );
  return true;
}

/** Draws one seam from its inputs alone and copies it to the seam's canvas. */
function paint(r: Renderer, s: Seam, time: number, still: boolean) {
  const rect = s.wrap.getBoundingClientRect();
  const dpr = DPR();
  const W = Math.max(1, Math.round(rect.width * dpr));
  const H = Math.max(1, Math.round(rect.height * dpr));
  const vh = window.innerHeight;
  // same range as a ScrollTrigger from "top bottom" to "bottom 30%"
  const p = still ? 1 : gsap.utils.clamp(0, 1, (vh - rect.top) / (rect.height + vh * 0.7));
  const { gl, canvas, U } = r;
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  if (s.cv.width !== W || s.cv.height !== H) { s.cv.width = W; s.cv.height = H; }
  gl.viewport(0, 0, W, H);
  gl.uniform2f(U!.uRes, W, H);
  gl.uniform1f(U!.uTime, still ? 0 : time);
  gl.uniform1f(U!.uP, p);
  gl.uniform1f(U!.uVel, still ? 0 : speed);
  gl.uniform1f(U!.uUp, s.up);
  gl.uniform1f(U!.uSeed, s.seed);
  gl.uniform1f(U!.uDpr, dpr);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  // same task as the draw, so the copy is always this frame's pixels
  s.ctx.clearRect(0, 0, W, H);
  s.ctx.drawImage(canvas, 0, 0);
  if (!s.drawn) { s.drawn = true; s.wrap.classList.remove("ink-break--flat"); }
}

function frame(time: number) {
  if (failed) return;
  if (!renderer) {
    if (!building) {
      building = true;
      cancelBuild = afterEntrance(build, () => fieldState.introDone);
    }
    return;
  }
  if (!link(renderer)) return;
  const still = prefersReducedMotion();
  // scroll speed straight from the page, eased once for everyone
  const y = window.scrollY;
  const dt = gsap.ticker.deltaRatio(60) / 60;
  const v = Math.min(1, Math.abs(y - lastY) / Math.max(dt, 1 / 240) / 2600);
  lastY = y;
  speed += (v - speed) * 0.08;
  if (!still && low() && ++tick & 1) return;
  seams.forEach((s) => {
    // still mode: draw each seam once, at rest
    if (still ? !s.drawn : s.visible) paint(renderer!, s, time, still);
  });
}

function register(s: Seam) {
  seams.add(s);
  io?.observe(s.wrap);
  if (!ticking) { ticking = true; gsap.ticker.add(frame); }
}

function unregister(s: Seam) {
  seams.delete(s);
  io?.unobserve(s.wrap);
  if (!seams.size && ticking) {
    ticking = false;
    gsap.ticker.remove(frame);
    if (!renderer) { cancelBuild(); building = false; }
  }
}

export default function InkBreak({ to, seed = 1 }: { to: "paper" | "ink"; seed?: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current, cv = cvRef.current;
    const ctx = cv?.getContext("2d");
    if (!wrap || !cv || !ctx) return;
    const s: Seam = { wrap, cv, ctx, up: to === "paper" ? 1 : 0, seed, visible: false, drawn: false };
    // a resting (reduced-motion) seam is drawn once; redraw it after a resize
    const ro = new ResizeObserver(() => { if (prefersReducedMotion()) s.drawn = false; });
    ro.observe(wrap);
    register(s);
    return () => {
      ro.disconnect();
      unregister(s);
      wrap.classList.add("ink-break--flat");
    };
  }, [to, seed]);

  return (
    <div ref={wrapRef} aria-hidden="true" className={`ink-break ink-break--${to} ink-break--flat pointer-events-none`}>
      <canvas ref={cvRef} className="block w-full h-full" />
    </div>
  );
}
