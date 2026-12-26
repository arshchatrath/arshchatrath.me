/**
 * The site's motion vocabulary.
 *
 * Every tween pulls its easing and duration from here. Before this existed each
 * animation invented its own numbers, which is the main reason the page read as
 * a pile of effects rather than one authored thing.
 */

export const EASE = {
  /** Arrivals. Fast start, long soft landing: the site's signature feel. */
  out: "expo.out",
  /** Things leaving, or collapsing inward. */
  in: "power2.in",
  /** Transitions between states, and anything scrubbed. */
  inOut: "expo.inOut",
  /** Idle loops (floating, breathing). Never used for arrivals. */
  ambient: "sine.inOut",
  /** The one place overshoot is allowed: an arrival that should feel physical. */
  pop: "back.out(1.7)",
} as const;

export const DUR = {
  fast: 0.35,
  base: 0.7,
  slow: 1.1,
  /** Ceiling for any single scene. Nothing on the site runs longer. */
  scene: 1.6,
} as const;

/** Stagger presets, so sequencing is consistent across sections. */
export const STAGGER = {
  /** letters */
  tight: 0.03,
  /** words and lines */
  base: 0.06,
  /** cards, rows, items */
  loose: 0.12,
} as const;

/** Scrubbed animations lag the scroll by this much, for weight without mush. */
export const SCRUB = 0.6;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type Tier = 0 | 1 | 2;

/**
 * Device capability tier, decided once.
 *   2 — full effects
 *   1 — reduced: lower DPR, calmer field
 *   0 — no WebGL / reduced-motion: static fallbacks only
 *
 * A 3D hero that drops to 18fps on a mid-range phone is worse than no 3D hero,
 * so we decide up front rather than hoping.
 */
let cachedTier: Tier | null = null;

export function deviceTier(): Tier {
  if (cachedTier !== null) return cachedTier;
  if (typeof window === "undefined") return (cachedTier = 0);
  if (prefersReducedMotion()) return (cachedTier = 0);

  // Phones and constrained devices never mount the WebGL renderer.
  // Avoid spinning up and tearing down a GPU context on their first paint.
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mem = nav.deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  if (mem <= 4 || cores <= 4 || (coarse && window.innerWidth < 900)) {
    return (cachedTier = 1);
  }
  // No WebGL at all -> tier 0.
  try {
    const c = document.createElement("canvas");
    const gl =
      c.getContext("webgl2") ||
      c.getContext("webgl") ||
      c.getContext("experimental-webgl");
    if (!gl) return (cachedTier = 0);
    // The probe is not the renderer. Release it immediately, especially on
    // browsers with a small WebGL context budget.
    (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    return (cachedTier = 0);
  }

  return (cachedTier = 2);
}

/**
 * Runs `cb` once the opening is over: after the loader hands over
 * (fieldState.introDone), the hero/nav entrance has had time to play, and the
 * browser is idle. Creating a WebGL context can block the main thread for up
 * to a second on Windows, so nothing builds one while the entrance plays.
 * Returns a cancel function.
 */
export function afterEntrance(cb: () => void, isIntroDone: () => boolean): () => void {
  let timer = 0, idle = 0, cancelled = false;
  const ric = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1));
  const wait = () => {
    if (cancelled) return;
    if (!isIntroDone()) { timer = window.setTimeout(wait, 100); return; }
    timer = window.setTimeout(() => { idle = ric(() => { if (!cancelled) cb(); }, { timeout: 800 }); }, 1800);
  };
  wait();
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
    (window.cancelIdleCallback ?? window.clearTimeout)(idle);
  };
}
