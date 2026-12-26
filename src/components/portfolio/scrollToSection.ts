import type Lenis from "lenis";
import { prefersReducedMotion } from "@/lib/motion";

/** A bounded trip keeps section links from fighting the next gesture,
 * even when the chapter starts on a fractional pixel after a resize. */
export function scrollToSection(lenis: Lenis | null, href: string, keyboard = false) {
  const target = document.querySelector<HTMLElement>(href);
  if (!target) return;
  const header = document.querySelector<HTMLElement>(".cover-nav");
  const top = href === "#top" ? 0 : Math.round(
    target.getBoundingClientRect().top + scrollY - (header?.offsetHeight ?? 72),
  );
  const focusTarget = () => {
    if (!keyboard) return;
    if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  };
  if (!lenis) {
    window.scrollTo({ top, behavior: "instant" });
    focusTarget();
    return;
  }
  lenis.scrollTo(top, {
    immediate: prefersReducedMotion(),
    duration: Math.min(1.25, .65 + Math.abs(top - scrollY) / 11000),
    easing: t => t * t * (3 - 2 * t),
    onComplete: focusTarget,
    force: true,
  });
}
