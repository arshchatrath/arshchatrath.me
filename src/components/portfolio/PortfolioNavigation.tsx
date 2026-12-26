import { scrollToSection } from "./scrollToSection";
import { NAV_LINKS } from "./content";
import { usePortfolioNavigation } from "./hooks/usePortfolioNavigation";
import type { MouseEvent as ReactMouseEvent, RefObject } from "react";
import type Lenis from "lenis";
import { prefersReducedMotion } from "@/lib/motion";
type ScrollProps = { lenisRef: RefObject<Lenis | null> };

// Hover: the label runs through random glyphs and resolves left to right,
// the same decode the hero intro uses. The link's aria-label keeps its
// accessible name steady while the visible text churns.
const GLYPHS = "ABCDEFGHKLMNOPRSTUVXYZ#%&*/<>";
const scrambleLabel = (e: ReactMouseEvent<HTMLElement>) => {
  const el = e.currentTarget.querySelector<HTMLElement>(".nav-label");
  if (!el || prefersReducedMotion()) return;
  const final = (el.dataset.text ??= el.textContent ?? "");
  cancelAnimationFrame(Number(el.dataset.raf ?? 0));
  const start = performance.now();
  const step = (now: number) => {
    const p = (now - start) / 420;
    el.textContent = p >= 1 ? final : [...final]
      .map((c, i) => (c === " " || p > i / final.length ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
      .join("");
    if (p < 1) el.dataset.raf = String(requestAnimationFrame(step));
  };
  el.dataset.raf = String(requestAnimationFrame(step));
};


export default function PortfolioNavigation({ lenisRef }: ScrollProps) {
  const { menuOpen, setMenuOpen, showResumeFab, menuBtnRef } = usePortfolioNavigation(lenisRef);
  return (
    <>
      <nav
        aria-label="Primary"
        className="nav-intro cover-nav fixed top-0 left-0 w-full z-40"
      >
        {/* first-load entrance layers (useHeroAnimation): the bar unrolls
            from the centre between two lit rollers, then flashes once */}
        <span aria-hidden="true" className="nav-fx nav-roll" />
        <span aria-hidden="true" className="nav-fx nav-roller nav-roller--l" />
        <span aria-hidden="true" className="nav-fx nav-roller nav-roller--r" />
        <span aria-hidden="true" className="nav-fx nav-flash" />
        <div className="cover-frame flex items-center justify-between">
          <div className="flex items-center gap-5">
          <a href="#top" className="cover-brand" onClick={(e) => {
            e.preventDefault();
            setMenuOpen(false);
            scrollToSection(lenisRef.current, "#top", e.detail === 0);
          }}>
            <img src="/icon.ico" alt="" width="29" height="32" /><span>Arsh Chatrath</span>
          </a>
          <span className="nav-chapter hidden xl:block font-mono text-xs tracking-widest uppercase opacity-60">01 / 09 · intro</span>
          </div>
          <div className="hidden sm:flex items-center gap-4 md:gap-6 lg:gap-10">
            {NAV_LINKS.map(({href, label}) => (
              <a key={href} href={href} aria-label={label} className="nav-link"
                onMouseEnter={scrambleLabel}
                onClick={(e) => { e.preventDefault(); scrollToSection(lenisRef.current, href, e.detail === 0); }}>
                <span className="nav-label">{label}</span>
              </a>
            ))}
            <a href="/figma" className="nav-link">Figma</a>
          </div>
          <a href="/resume" className="cover-resume hidden sm:flex">Resume <span aria-hidden="true">↗</span></a>
          <a
            href="/resume"
            className={`resume-fab${showResumeFab && !menuOpen ? " on" : ""}`}
            tabIndex={showResumeFab && !menuOpen ? 0 : -1}
            aria-hidden={!(showResumeFab && !menuOpen)}
          >
            Resume <span aria-hidden="true">&#8599;</span>
          </a>
          <button
            ref={menuBtnRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="phone-menu"
            onClick={() => setMenuOpen((o) => !o)}
            className="menu-btn sm:hidden inline-flex items-center gap-3 font-mono text-xs tracking-[0.3em] uppercase text-[#f5f0e8]/85"
          >
            {menuOpen ? "Close" : "Menu"}
            <span className="menu-icon" aria-hidden="true"><i /><i /></span>
          </button>
        </div>
      </nav>

      {/* Phone menu: every section, the resume and the Figma file, big and
          easy to tap. Under the bar, so the button stays reachable. */}
      <div id="phone-menu" data-lenis-prevent className={`phone-menu sm:hidden${menuOpen ? " open" : ""}`} inert={!menuOpen}>
        <ul>
          {[...NAV_LINKS, { href: "/resume", label: "Resume" }, { href: "/figma", label: "Figma" }].map((l, i) => (
            <li key={l.href} style={{ transitionDelay: menuOpen ? `${90 + i * 45}ms` : "0ms" }}>
              <a
                href={l.href}
                onClick={(e) => {
                  setMenuOpen(false);
                  if (!l.href.startsWith("#")) return;
                  e.preventDefault();
                  // after the page is unfrozen
                  requestAnimationFrame(() => scrollToSection(lenisRef.current, l.href, e.detail === 0));
                }}
              >
                <span className="phone-menu-idx">{String(i + 1).padStart(2, "0")}</span>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a href="mailto:achatrath_be23@thapar.edu" className="phone-menu-mail">achatrath_be23@thapar.edu</a>
      </div>
    </>
  );
}
