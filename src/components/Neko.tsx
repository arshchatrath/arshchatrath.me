import { useEffect, useRef, useState } from "react";
import nekoSprite from "@imgs/oneko.gif";
import { fieldState } from "@/gl/fieldState";

/**
 * Oneko — the cat that chases the cursor.
 *
 * Sprite sheet is the original `oneko` bitmap (256x128, sixteen 32x32 frames),
 * which descends from the 1989 NEC PC-9801 `NEKO.COM` and is public domain.
 * Behaviour follows the classic script: the cat runs toward the pointer, and
 * when it catches up it idles, washes itself, gets tired and falls asleep.
 *
 * Tinted to the site palette rather than left as the raw black sprite, which
 * would be invisible on a near-black page.
 *
 * It lives on a "Do you like cats?" switch in the bottom-right corner. On (every
 * time the site opens) it chases the pointer; switched off, it walks back to
 * the switch and curls up for the rest of the visit.
 *
 * On phone-sized screens there's no switch and nothing to chase: the cat
 * just sleeps on the floating Resume button, and comes and goes with it.
 */

const SPRITES: Record<string, [number, number][]> = {
  idle: [[-3, -3]],
  alert: [[-7, -3]],
  scratchSelf: [
    [-5, 0],
    [-6, 0],
    [-7, 0],
  ],
  scratchWallN: [
    [0, 0],
    [0, -1],
  ],
  scratchWallS: [
    [-7, -1],
    [-6, -2],
  ],
  scratchWallE: [
    [-2, -2],
    [-2, -3],
  ],
  scratchWallW: [
    [-4, 0],
    [-4, -1],
  ],
  tired: [[-3, -2]],
  sleeping: [
    [-2, 0],
    [-2, -1],
  ],
  N: [
    [-1, -2],
    [-1, -3],
  ],
  NE: [
    [0, -2],
    [0, -3],
  ],
  E: [
    [-3, 0],
    [-3, -1],
  ],
  SE: [
    [-5, -1],
    [-5, -2],
  ],
  S: [
    [-6, -3],
    [-7, -2],
  ],
  SW: [
    [-5, -3],
    [-6, -1],
  ],
  W: [
    [-4, -2],
    [-4, -3],
  ],
  NW: [
    [-1, 0],
    [-1, -1],
  ],
};

const SPEED = 10;
const FRAME_MS = 100;

export default function Neko() {
  const ref = useRef<HTMLDivElement>(null);
  const switchRef = useRef<HTMLButtonElement>(null);
  // Only where there's a pointer to chase and motion is welcome.
  const [mode, setMode] = useState<"off" | "phone" | "pointer">("off");
  const enabled = mode === "pointer";
  // On every time the site opens; switching it off lasts for this visit.
  const [follow, setFollow] = useState(true);
  const followRef = useRef(follow);
  useEffect(() => {
    followRef.current = follow;
  }, [follow]);

  useEffect(() => {
    const phone = matchMedia("(max-width: 639px)");
    const coarse = matchMedia("(pointer: coarse)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMode(reduced.matches ? "off" : phone.matches ? "phone" : coarse.matches ? "off" : "pointer");
    sync();
    const queries = [phone, coarse, reduced];
    queries.forEach(query => query.addEventListener("change", sync));
    return () => queries.forEach(query => query.removeEventListener("change", sync));
  }, []);

  useEffect(() => {
    if (mode === "off") return;
    const onPhone = mode === "phone";
    const resume = onPhone ? document.querySelector(".resume-fab") : null;
    if (onPhone && !resume) return;
    const el = ref.current;
    if (!el) return;

    // Home is on top of the switch, near its knob (on phones, on top of the
    // Resume button's right end).
    const home = () => {
      const r = (onPhone ? resume : switchRef.current)?.getBoundingClientRect();
      return r ? { x: r.right - (onPhone ? 17 : 26), y: r.top - (onPhone ? 9 : 13) } : { x: window.innerWidth - 60, y: window.innerHeight - 70 };
    };

    let nekoX = -100;
    let nekoY = -100;
    let placed = false;
    let mouseX = 0;
    let mouseY = 0;

    let frameCount = 0;
    let idleTime = 0;
    let idleAnimation: string | null = null;
    let idleFrame = 0;
    let timer = 0;

    const setSprite = (name: string, frame: number) => {
      const set = SPRITES[name];
      const [x, y] = set[frame % set.length];
      el.style.backgroundPosition = `${x * 32}px ${y * 32}px`;
    };

    const resetIdle = () => {
      idleAnimation = null;
      idleFrame = 0;
    };

    const idle = () => {
      idleTime += 1;

      // At home it naps; out chasing, it occasionally picks something to do.
      if ((onPhone || !followRef.current) && idleTime > 6 && idleAnimation === null) idleAnimation = "sleeping";
      if (idleTime > 10 && Math.floor(Math.random() * 200) === 0 && idleAnimation === null) {
        const options = ["sleeping", "scratchSelf"];
        if (nekoX < 32) options.push("scratchWallW");
        if (nekoY < 32) options.push("scratchWallN");
        if (nekoX > window.innerWidth - 32) options.push("scratchWallE");
        if (nekoY > window.innerHeight - 32) options.push("scratchWallS");
        idleAnimation = options[Math.floor(Math.random() * options.length)];
      }

      switch (idleAnimation) {
        case "sleeping":
          if (idleFrame < 8) {
            setSprite("tired", 0);
            break;
          }
          setSprite("sleeping", Math.floor(idleFrame / 4));
          if (idleFrame > 192) resetIdle();
          break;
        case "scratchWallN":
        case "scratchWallS":
        case "scratchWallE":
        case "scratchWallW":
        case "scratchSelf":
          setSprite(idleAnimation, idleFrame);
          if (idleFrame > 9) resetIdle();
          break;
        default:
          setSprite("idle", 0);
          return;
      }
      idleFrame += 1;
    };

    const step = () => {
      frameCount += 1;
      const following = !onPhone && followRef.current;
      const target = following ? { x: mouseX, y: mouseY } : home();
      const diffX = nekoX - target.x;
      const diffY = nekoY - target.y;
      const distance = Math.hypot(diffX, diffY);

      // Close enough: settle down (exactly on its spot when going home).
      if (distance < SPEED || (following && distance < 48)) {
        if (!following) {
          nekoX = target.x;
          nekoY = target.y;
        }
        idle();
        return;
      }

      resetIdle();
      // Woken up: a beat of surprise before it runs.
      if (idleTime > 1) {
        setSprite("alert", 0);
        idleTime = Math.min(idleTime, 7) - 1;
        return;
      }

      let direction = diffY / distance > 0.5 ? "N" : "";
      direction += diffY / distance < -0.5 ? "S" : "";
      direction += diffX / distance > 0.5 ? "W" : "";
      direction += diffX / distance < -0.5 ? "E" : "";
      setSprite(direction || "idle", frameCount);

      nekoX -= (diffX / distance) * SPEED;
      nekoY -= (diffY / distance) * SPEED;
      nekoX = Math.min(Math.max(16, nekoX), window.innerWidth - 16);
      nekoY = Math.min(Math.max(16, nekoY), window.innerHeight - 16);
    };

    // The sprite animates at 10fps by design — running it at display rate makes
    // it look like it's skating rather than trotting.
    const loop = () => {
      if (document.hidden) return;
      const show = fieldState.introDone && (!onPhone || resume?.classList.contains("on"));
      const opacity = show ? "1" : "0";
      if (el.style.opacity !== opacity) el.style.opacity = opacity;
      const panel = switchRef.current?.parentElement;
      if (panel && panel.style.opacity !== opacity) panel.style.opacity = opacity;
      if (show) {
        if (!placed || onPhone) {
          ({ x: nekoX, y: nekoY } = home());
          mouseX = nekoX;
          mouseY = nekoY;
          placed = true;
        }
        step();
        el.style.transform = `translate3d(${nekoX - 16}px, ${nekoY - 16}px, 0)`;
      }
      timer = window.setTimeout(loop, FRAME_MS);
    };
    const onVisibility = () => {
      clearTimeout(timer);
      if (!document.hidden) loop();
    };

    const onMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    if (!onPhone) window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    loop();

    return () => {
      clearTimeout(timer);
      el.style.opacity = "0";
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onMove);
    };
  }, [mode]);

  return (
    <>
      {enabled && (
        <section aria-label="Cat animation" className="cat-switch fixed bottom-4 right-4 z-[9995]" style={{ opacity: 0, transition: "opacity 0.6s ease" }}>
          <button
            ref={switchRef}
            type="button"
            role="switch"
            aria-checked={follow}
            data-hover
            onClick={() => setFollow((f) => !f)}
            className="flex items-center gap-3 rounded-full border border-white/10 bg-[#0b0b0b]/85 py-2 pl-4 pr-2.5 font-mono text-xs tracking-[0.06em] text-[#f5f0e8]/75 transition-colors hover:border-[#00B4D8]/50 hover:text-[#f5f0e8]"
          >
            <span className="max-[1200px]:sr-only">Do you like cats?</span>
            <span aria-hidden="true" className="min-[1200px]:hidden">Cats</span>
            <span
              aria-hidden="true"
              className={`relative h-[18px] w-8 rounded-full transition-colors duration-300 ${follow ? "bg-[#00B4D8]" : "bg-white/15"}`}
            >
              <span
                className="absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-full bg-[#f5f0e8] transition-transform duration-300"
                style={{ transform: follow ? "translateX(14px)" : "none" }}
              />
            </span>
          </button>
        </section>
      )}
      <div
        ref={ref}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[9996]"
        style={{
          width: 32,
          height: 32,
          opacity: 0,
          transition: "opacity 0.6s ease",
          imageRendering: "pixelated",
          backgroundImage: `url(${nekoSprite})`,
          // The raw sprite is a black cat — invisible on a near-black page.
          filter: "invert(1) drop-shadow(0 0 6px rgba(0,180,216,0.5))",
          willChange: "transform",
        }}
      />
    </>
  );
}
