import { scrollToSection } from "./scrollToSection";
import { useState, useEffect, useRef } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projectTop } from "./workLayout";
import { CATEGORIES, PROJECTS } from "./content";
import type { RefObject } from "react";
import type Lenis from "lenis";
type ScrollProps = { lenisRef: RefObject<Lenis | null> };


export default function WorkSection({ lenisRef }: ScrollProps) {
  const [category, setCategory] = useState(0);
  const indexRef = useRef<HTMLElement>(null);
  useEffect(() => {
    // Category panels and wrapping labels change the start of the entire deck.
    const index = indexRef.current!;
    let height = index.offsetHeight;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      if (height === index.offsetHeight) return;
      height = index.offsetHeight;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    observer.observe(index);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  const jumpToProject = (i: number, keyboard = false) => {
    const cards = document.querySelectorAll<HTMLElement>(".work-card");
    if (!cards[i]) return;
    if (!keyboard) cards[i].focus({ preventScroll: true });
    const y = projectTop(cards[i]);
    const cs = getComputedStyle(cards[i]);
    const header = document.querySelector<HTMLElement>(".cover-nav");
    const stick = cs.position === "sticky" ? parseFloat(cs.top) || 0 : (header?.offsetHeight ?? 72) + 12;
    if (lenisRef.current) lenisRef.current.scrollTo(y - stick, { duration: 0.85, immediate: keyboard || window.matchMedia("(prefers-reduced-motion: reduce)").matches });
    else window.scrollTo({ top: y - stick, behavior: "smooth" });
  };
  return (
      <section id="work" className="work-section relative section-pad">
        {/* Heading left. The ticker runs out from behind it to the right
            edge, fading in where it meets the heading, so it never crosses
            the text. On phones the heading is full width: ticker below it. */}
        <div className="work-head max-w-7xl mx-auto w-full md:flex md:items-center md:gap-6">
          <div className="reveal-wrap overflow-hidden shrink-0">
            <h2 className="reveal-heading" style={{ fontFamily: "var(--ff-display)", fontWeight: 800, fontSize: "clamp(1.8rem, 4vw, 3.8rem)", letterSpacing: "-0.02em" }}>
              SELECTED WORK
            </h2>
          </div>
          <div aria-hidden="true" className="work-ticker mt-4 md:mt-0 min-w-0 md:flex-1 overflow-hidden border-y border-[#00B4D8]/20 bg-[#00B4D8]/[0.03] py-1.5 mx-[calc((100%-100vw)/2)] md:ml-0">
            <div className="ticker-track flex gap-12 whitespace-nowrap">
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} className="text-[#00B4D8] font-mono text-xs tracking-[0.35em] uppercase shrink-0">
                  SEVEN PROJECTS · THREE DISCIPLINES ·
                </span>
              ))}
            </div>
          </div>
        </div>

        <nav ref={indexRef} className="project-index max-w-7xl mx-auto" aria-label="Jump to a project">
          {CATEGORIES.map((c, n) => (
            <div key={c.name} className="project-group" data-open={category === n}>
              <button type="button" aria-expanded={category === n} aria-controls={`project-group-${n}`}
                onClick={() => setCategory(category === n ? -1 : n)}>
                {c.name}<span aria-hidden="true">{category === n ? "−" : "+"}</span>
                {category !== n && <small>{c.blurb}</small>}
              </button>
              <div id={`project-group-${n}`} hidden={category !== n}>
                {PROJECTS.map((project, i) => project.category === c.name && (
                  <button type="button" key={project.index} onClick={() => jumpToProject(i)}>
                    {project.img && <img src={project.img} width={52} height={24} loading="lazy" alt="" />}
                    {project.title}<span aria-hidden="true">↓</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="max-w-7xl mx-auto w-full mt-[var(--space-block)] grid lg:grid-cols-[190px_minmax(0,1fr)] gap-10">
          {/* Category rail — tracks which discipline you are reading */}
          <nav aria-label="Project categories" className="hidden lg:block">
            <div className="sticky top-32 flex flex-col gap-7" style={{ fontFamily: "var(--ff-body)" }}>
              {CATEGORIES.map((c) => {
                const count = PROJECTS.filter((x) => x.category === c.name).length;
                return (
                  <button
                    key={c.name}
                    type="button"
                    data-hover
                    data-cursor="JUMP"
                    onClick={() => jumpToProject(PROJECTS.findIndex(p => p.category === c.name))}
                    className="cat-item block w-full cursor-pointer text-left"
                    data-cat={c.name}
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="cat-dot h-1.5 w-1.5 rounded-full bg-[#00B4D8]/30 transition-colors" />
                      <span className="cat-name font-mono text-xs uppercase tracking-[0.22em] text-[#f5f0e8]/55 transition-colors">
                        {c.name}
                      </span>
                      <span className="font-mono text-xs text-[#f5f0e8]/55">{String(count).padStart(2, "0")}</span>
                    </div>
                    <p className="cat-blurb mt-1 pl-3.5 text-xs leading-snug text-[#f5f0e8]/55 transition-colors">
                      {c.blurb}
                    </p>
                  </button>
                );
              })}
            </div>
          </nav>

          <div>
          {/* The pile: each panel sticks a little lower than the last, so they
              stack into an ordered deck instead of scrolling past. */}
          <div className="flex flex-col gap-8">
            {PROJECTS.map((proj, i) => (
              <article
                key={proj.index}
                tabIndex={-1}
                aria-label={proj.title}
                onFocus={event => {
                  // A previous sticky card can still own focus underneath the next.
                  const target = event.target;
                  if (target === event.currentTarget || !target.matches(":focus-visible")) return;
                  const rect = target.getBoundingClientRect();
                  const front = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
                  if (!target.contains(front)) jumpToProject(i, true);
                }}
                data-cat={proj.category}
                className="work-card group opacity-0 relative md:sticky rounded-2xl border border-white/12 bg-[#0b0b0b] overflow-hidden shadow-[0_-8px_40px_-12px_rgba(0,0,0,0.9),0_30px_80px_-40px_rgba(0,0,0,1)]"
                style={{ "--project-top": (100 + i * 7) + "px" } as React.CSSProperties}
              >
                {/* Match the banner to the available card width. */}
                <div className="relative flex items-center justify-center overflow-hidden border-b border-white/8 bg-[#161616] min-h-[88px] md:min-h-[120px]">
                  {proj.img ? (
                    <img src={proj.img} width={1000} height={194} alt="" className="w-full h-[88px] md:h-[120px] object-contain transition-transform duration-700 ease-out group-hover:scale-[1.04]" loading="lazy" decoding="async" />
                  ) : (
                    <div className="project-flow flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-6 text-center">
                      {proj.flow?.map((f) => (
                        <span
                          key={f}
                          className={
                            "font-mono text-[11px] md:text-xs tracking-[0.1em] md:tracking-[0.25em] " +
                            (f.startsWith("→") ? "text-[#00B4D8]" : "text-[#f5f0e8]/70")
                          }
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  )}
                  <span className="project-number">
                    {proj.index} / {String(PROJECTS.length).padStart(2, "0")}
                  </span>
                </div>

                <span className="block h-px w-full origin-left scale-x-0 bg-gradient-to-r from-[#00B4D8] via-[#00B4D8]/40 to-transparent transition-transform duration-500 ease-out group-hover:scale-x-100" />

                <div className="p-4 sm:p-6 md:p-8" style={{ fontFamily: "var(--ff-body)" }}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-xs uppercase tracking-[0.28em] text-[#00B4D8]">
                      {proj.category}
                    </span>
                    {proj.links && (
                      <div className="relative z-[3] flex flex-wrap gap-2">
                        {proj.links.map((l) => {
                          const gh = l.href.includes("github.com");
                          return (
                            <a
                              key={l.href}
                              href={l.href}
                              target="_blank"
                              rel="noreferrer noopener"
                              data-hover
                              data-cursor="OPEN"
                              aria-label={`${l.label}: ${proj.title} (opens in a new tab)`}
                              className={"work-link " + (gh ? "work-link--code" : "work-link--live")}
                            >
                              {gh ? (
                                <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="currentColor">
                                  <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
                                </svg>
                              ) : (
                                <span aria-hidden="true" className="work-link-dot" />
                              )}
                              <span>{gh ? (l.label === "Code" ? "GitHub" : l.label) : "Live site"}</span>
                              <span aria-hidden="true" className="work-link-arrow">↗</span>
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <h3 className="mt-3 text-[#f5f0e8] font-bold leading-tight" style={{ fontFamily: "var(--ff-display)", fontSize: "clamp(1.4rem, 2.6vw, 2.1rem)" }}>
                    {proj.title}
                  </h3>

                  <div className="mt-4 grid gap-4 md:mt-6 md:gap-6 md:grid-cols-2">
                    <dl className="flex flex-col gap-3 md:gap-4">
                      {[
                        ["Problem", proj.problem],
                        ["My Role", proj.role],
                        ["Approach", proj.approach],
                      ].map(([label, text]) => (
                        <div key={label} className="work-cap border-l border-white/12 pl-3 md:pl-4">
                          <dt className="font-mono text-xs uppercase tracking-[0.2em] text-[#00B4D8]/85">{label}</dt>
                          <dd className="mt-1 text-sm leading-normal md:leading-relaxed text-[#f5f0e8]/85">{text}</dd>
                        </div>
                      ))}
                    </dl>

                    <div className="flex flex-col gap-3 md:gap-4">
                      <div className="work-cap work-result rounded-lg border border-[#00B4D8]/25 bg-[#00B4D8]/[0.07] px-4 py-3">
                        <span className="block font-mono text-xs uppercase tracking-[0.2em] text-[#00B4D8]">Result</span>
                        <p className="mt-1 text-[14px] font-semibold leading-relaxed text-[#f5f0e8]">{proj.result}</p>
                      </div>
                      <div className="work-cap flex flex-wrap gap-1.5 md:gap-2">
                        {proj.stack.map((t) => (
                          <span key={t} className="rounded-full border border-white/12 px-2 md:px-3 py-1 font-mono text-[11px] md:text-xs uppercase tracking-[0.06em] md:tracking-[0.15em] text-[#f5f0e8]/70">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="project-step">
                  <button type="button" disabled={!i} onClick={() => jumpToProject(i - 1)}>← Previous</button>
                  {i + 1 < PROJECTS.length
                    ? <button type="button" onClick={() => jumpToProject(i + 1)}>Next project →</button>
                    : <button type="button" onClick={e => scrollToSection(lenisRef.current, "#work", e.detail === 0)}>All projects ↑</button>}
                </div>
              </article>
            ))}
          </div>
          </div>
        </div>
      </section>
  );
}
