import { useEffect, useRef, type RefObject } from "react";
import type Lenis from "lenis";

/**
 * Scroll indicator copied from the Santioni site: no track, just a short,
 * fixed-size slim pill on the right edge. It inverts against whatever is
 * behind it (ink on paper, paper on ink), and stretches like a drop of
 * liquid with scroll speed. It replaces the native scrollbar on this route,
 * so it can be dragged like one.
 */
const INSET = 10; // px kept clear at the top and bottom of the rail

export default function ScrollRail({ lenisRef }: { lenisRef: RefObject<Lenis | null> }) {
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const thumb = thumbRef.current;
    if (!thumb) return;
    const root = document.documentElement;
    root.classList.add("rail-scroll");

    let h = 0;
    let settle = 0;
    const travel = () => innerHeight - h - INSET * 2;
    let range = 0;
    const update = () => {
      const p = range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0;
      thumb.style.transform = `translate3d(0, ${INSET + p * travel()}px, 0)`;
      // stretch with speed, anchored on the trailing end like a moving drop
      const v = lenisRef.current?.velocity ?? 0;
      thumb.style.setProperty("--stretch", String(1 + Math.min(Math.abs(v) / 30, 0.9)));
      thumb.style.setProperty("--origin", v < 0 ? "bottom" : "top");
      clearTimeout(settle);
      settle = window.setTimeout(() => thumb.style.setProperty("--stretch", "1"), 140);
    };
    // Document height only changes on layout, not on each scroll event.
    const measure = () => {
      h = innerWidth < 768 ? 44 : 68;
      range = Math.max(0, root.scrollHeight - innerHeight);
      thumb.style.height = `${h}px`;
      update();
    };
    measure();

    // drag the pill to scroll, like a native thumb
    let drag: { y: number; s: number } | null = null;
    const onDown = (e: PointerEvent) => {
      drag = { y: e.clientY, s: scrollY };
      thumb.setPointerCapture(e.pointerId);
      thumb.classList.add("is-dragging");
      e.preventDefault();
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const to = drag.s + ((e.clientY - drag.y) / Math.max(1, travel())) * range;
      const lenis = lenisRef.current;
      if (lenis) lenis.scrollTo(to, { immediate: true }); else scrollTo(0, to);
    };
    const onUp = () => { drag = null; thumb.classList.remove("is-dragging"); };

    const ro = new ResizeObserver(measure); // the page grows as sections build
    ro.observe(document.body);
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", measure);
    thumb.addEventListener("pointerdown", onDown);
    thumb.addEventListener("pointermove", onMove);
    thumb.addEventListener("pointerup", onUp);
    thumb.addEventListener("pointercancel", onUp);
    return () => {
      root.classList.remove("rail-scroll");
      ro.disconnect();
      clearTimeout(settle);
      removeEventListener("scroll", update);
      removeEventListener("resize", measure);
      thumb.removeEventListener("pointerdown", onDown);
      thumb.removeEventListener("pointermove", onMove);
      thumb.removeEventListener("pointerup", onUp);
      thumb.removeEventListener("pointercancel", onUp);
    };
  }, [lenisRef]);

  return (
    <div aria-hidden="true" className="scroll-rail">
      <div ref={thumbRef} className="scroll-rail-thumb" data-cursor="DRAG"><span className="scroll-rail-ink" /></div>
    </div>
  );
}
