import { scrollToSection } from "./scrollToSection";
import { Fragment } from "react";
import BinaryRain from "@/components/BinaryRain";
import type { RefObject } from "react";
import type Lenis from "lenis";
import HeroPortrait from "./HeroPortrait";
import { HERO_PROOF, HERO_TAGLINE, HERO_NAME, HERO_LEAD, HERO_LEAD_WORDS } from "./content";

function Orbit() {
  return (
    <svg className="cover-orbit" viewBox="0 0 600 600" aria-hidden="true">
      <g transform="rotate(-26 300 300)" fill="none" stroke="currentColor">
        <path className="orbit-line" pathLength="1" d="M44 377 A346 114 0 0 1 556 223 A346 114 0 0 1 44 377Z" />
        <circle className="orbit-tip" cx="44" cy="377" r="6" fill="currentColor" />
      </g>
    </svg>
  );
}

export default function HeroSection({ lenisRef, onReplay }: { lenisRef: RefObject<Lenis | null>; onReplay: () => void }) {
  return (
    <section id="top" className="hero-section cover relative" aria-labelledby="cover-title">
        <div className="absolute inset-0 pointer-events-none hero-glow-bg" />
        {/* Binary rain on the right, fading out towards the text (wide screens) */}
        <BinaryRain />

        {/* Water drop: a lens (set from the effect) laid on a flat grey map.
            Grey means "don't move"; sRGB keeps that grey the exact midpoint. */}
        <svg aria-hidden="true" width="0" height="0" className="absolute">
          <filter id="hero-liquid" x="-5%" y="-25%" width="110%" height="150%" colorInterpolationFilters="sRGB">
            <feFlood floodColor="rgb(128,128,128)" result="flat" />
            <feImage x="0" y="0" width="0" height="0" preserveAspectRatio="none" result="lens" />
            <feMerge result="map">
              <feMergeNode in="flat" />
              <feMergeNode in="lens" />
            </feMerge>
            <feDisplacementMap in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>

      <div className="cover-stage cover-frame">
        <div className="cover-copy">
          <div className="hero-kicker-wrap">
          <p className="cover-role hero-kicker">
            <span className="sr-only">{HERO_TAGLINE}</span>
            <span aria-hidden="true">
              {Array.from(HERO_TAGLINE, (ch, i) => <span className="tag-char inline-block" key={i}>{ch === " " ? "\u00a0" : ch}</span>)}
            </span>
          </p>
          <button type="button" className="intro-replay" onClick={onReplay} aria-label="Replay intro" title="Replay intro">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 4v6h6M3.6 10a8.5 8.5 0 1 1 .8 6"/>
            </svg>
          </button>
          </div>
          <h1 id="cover-title" className="hero-name" aria-label="Arsh Chatrath">
            <span aria-hidden="true">
              {HERO_NAME.split(" ").map(word => (
                <span key={word} className="name-line">
                  {Array.from(word, (ch, i) => <span className="hero-char inline-block" key={i}>{ch}</span>)}
                </span>
              ))}
            </span>
          </h1>
          <p className="cover-bio hero-lead">
            <span className="sr-only">{HERO_LEAD.replace(/[[\]]/g, "")}</span>
            <span aria-hidden="true">
              {HERO_LEAD_WORDS.map(({w,em},i) => (
                <Fragment key={i}><span className={em ? "lead-word em" : "lead-word"}>{w}</span>{" "}</Fragment>
              ))}
            </span>
          </p>
          <div className="hero-cta">
            {["#work", "#hire"].map((href, i) => (
              <a data-hover data-magnetic href={href} key={href} onClick={e => {
                e.preventDefault();
                scrollToSection(lenisRef.current, href, e.detail === 0);
              }}>
                {i ? "Get in touch" : "View work"} <span aria-hidden="true">{i ? "↗" : "↓"}</span>
              </a>
            ))}
          </div>
        </div>
        <div className="cover-art hero-stamp">
          <div className="cover-disc" />
          <Orbit />
          <HeroPortrait />
        </div>
      </div>
      <div className="cover-results hero-stats">
        <ul className="cover-frame grid-flow-dense">
          {HERO_PROOF.map(({n,v}) => <li key={v}><b className="stat-num overflow-hidden"><span className="block"><span className="stat-count">{n}</span><span>+</span></span></b>{v}</li>)}
          <li><a href="#about" onClick={e => {e.preventDefault(); scrollToSection(lenisRef.current, "#about", e.detail === 0);}}>Scroll to explore <span aria-hidden="true">↓</span></a></li>
        </ul>
      </div>
    </section>
  );
}
