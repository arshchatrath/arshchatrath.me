import { useEffect, useRef, useState, type RefObject } from "react";
import type Lenis from "lenis";

export function usePortfolioNavigation(lenisRef: RefObject<Lenis | null>) {
  // phone menu (the section links don't fit in the bar on phones)
  const [menuOpen, setMenuOpen] = useState(false);
  // phones: a compact header link, outside the cover and project deck
  const [showResumeFab, setShowResumeFab] = useState(false);
  useEffect(() => {
    const visible = new Set<Element>();
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setShowResumeFab(!visible.size);
    });
    document.querySelectorAll(".hero-section, .work-section, .hire-section").forEach(section => io.observe(section));
    return () => io.disconnect();
  }, []);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  // Phone menu: freeze the page behind it, close on Escape, and hand focus
  // back to the button when it closes.
  useEffect(() => {
    if (!menuOpen) return;
    const desktop = matchMedia("(min-width: 640px)");
    const closeOnResize = () => { if (desktop.matches) setMenuOpen(false); };
    desktop.addEventListener("change", closeOnResize);
    const lenis = lenisRef.current;
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
      if (e.key !== "Tab") return;
      const first = menuBtnRef.current;
      const last = document.querySelector<HTMLElement>(".phone-menu-mail");
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      desktop.removeEventListener("change", closeOnResize);
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      lenis?.start();
      menuBtnRef.current?.focus({ preventScroll: true });
    };
  }, [menuOpen]);
  return { menuOpen, setMenuOpen, showResumeFab, menuBtnRef };
}
