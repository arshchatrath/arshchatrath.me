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
        className="nav-intro fixed top-0 left-0 w-full z-40 flex items-center justify-between gutter-x py-4 sm:py-5 bg-[#0a0a0a]/90 border-b border-white/5"
      >
        {/* first-load entrance layers (useHeroAnimation): the bar unrolls
            from the centre between two lit rollers, then flashes once */}
        <span aria-hidden="true" className="nav-fx nav-roll" />
        <span aria-hidden="true" className="nav-fx nav-roller nav-roller--l" />
        <span aria-hidden="true" className="nav-fx nav-roller nav-roller--r" />
        <span aria-hidden="true" className="nav-fx nav-flash" />
        <div className="flex items-center gap-5">
          <a
          href="#top"
          data-hover
          onClick={(e) => { e.preventDefault(); lenisRef.current?.scrollTo(0); }}
          className="font-mono text-xs tracking-[0.3em] uppercase text-[#f5f0e8]/80 hover:text-[#00B4D8] transition-colors"
          style={{ fontFamily: "var(--ff-body)" }}
        >
          Arsh Chatrath
        </a>
          <span className="nav-chapter hidden lg:block font-mono text-xs tracking-[0.3em] uppercase text-[#f5f0e8]/55">
          01 / 09 &middot; intro
        </span>
        </div>
        <div className="flex items-center gap-4 md:gap-7">
          {NAV_LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              data-hover
              aria-label={label}
              onMouseEnter={scrambleLabel}
              onClick={(e) => { e.preventDefault(); lenisRef.current?.scrollTo(href, { offset: -72 }); }}
              className="nav-link hidden sm:inline font-mono text-xs tracking-[0.3em] uppercase text-[#f5f0e8]/70 hover:text-[#00B4D8] transition-colors"
            >
              <span className="nav-label">{label}</span>
            </a>
          ))}
          <a
            href="/resume"
            data-hover
            data-cursor="OPEN"
            aria-label="Resume"
            onMouseEnter={scrambleLabel}
            className="nav-link hidden sm:inline font-mono text-xs tracking-[0.3em] uppercase text-[#f5f0e8]/70 hover:text-[#00B4D8] transition-colors"
          >
            <span className="nav-label">Resume</span>
          </a>
          <a
            href="/figma"
            data-hover
            data-magnetic
            data-cursor="OPEN"
            className="group hidden sm:inline-block font-mono text-xs tracking-[0.3em] uppercase text-[#0a0a0a] bg-[#00B4D8] px-4 py-2 rounded-full hover:scale-105 transition-transform duration-200 shadow-[0_0_20px_rgba(0,180,216,0.25)]"
          >
            <span className="roll" data-text="Figma"><span className="roll-in">Figma</span></span>
          </a>
          {/* Phones: one Menu button instead of a squashed row of links */}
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

      {/* Phones: a floating Resume button in the bottom-right corner (where
          the cat switch sits on bigger screens). Shows once the hero's own
          Resume link has scrolled away; hidden while the menu is open. */}
      <a
        href="/resume"
        className={`resume-fab${showResumeFab && !menuOpen ? " on" : ""}`}
        tabIndex={showResumeFab && !menuOpen ? 0 : -1}
        aria-hidden={!(showResumeFab && !menuOpen)}
      >
        Resume <span aria-hidden="true">↗</span>
      </a>

      {/* Phone menu: every section, the resume and the Figma file, big and
          easy to tap. Under the bar, so the button stays reachable. */}
      <div id="phone-menu" className={`phone-menu sm:hidden${menuOpen ? " open" : ""}`} inert={!menuOpen}>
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
                  requestAnimationFrame(() => lenisRef.current?.scrollTo(l.href, { offset: -64 }));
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
