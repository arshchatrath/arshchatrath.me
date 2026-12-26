import { useEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EASE, DUR, STAGGER, prefersReducedMotion } from "@/lib/motion";
import { LEAD_NOISE, getLensMap } from "../animation-constants";
gsap.registerPlugin(ScrollTrigger);

export function useHeroAnimation(intro: boolean, nameEngraved: RefObject<boolean>) {
  // ── Hero: entrance and the living name ───────────────────────────────────
  // Runs the moment the loader hands over, on its own, so nothing heavier
  // competes with it while the loader fades.
  useEffect(() => {
    if (!intro || prefersReducedMotion()) return;

      // ── SECTION 1: Hero ─────────────────────────────────────────────────────
      // Each letter of the name has two live font axes: width (75 to 100) and
      // weight. heroState holds the current values and a ticker eases them toward
      // targets set by the pointer (letters near it widen), the scroll (the name
      // thins as it leaves) and a single breath after the entrance.
      const heroChars = gsap.utils.toArray<HTMLElement>(".hero-char");
      const heroState = heroChars.map(() => ({ w: 75, g: 760, breath: 0 }));
      let heroCenters: { x: number; y: number }[] = [];
      let heroRadius = 150;
      // intro words, for the spotlight (leadTick, below)
      const leadWords = gsap.utils.toArray<HTMLElement>(".lead-word").map((el) => ({
        el, base: el.classList.contains("em") ? 1 : 0.7, o: el.classList.contains("em") ? 1 : 0.7, y: 0, cx: 0, cy: 0,
      }));
      const cacheLead = () => leadWords.forEach((w) => {
        const r = w.el.getBoundingClientRect();
        w.cx = r.left + r.width / 2 + scrollX;
        w.cy = r.top + r.height / 2 + scrollY;
      });
      const nameEl = document.querySelector<HTMLElement>(".hero-name");
      const nameBox = { x: 0, y: 0, w: 0, h: 0 };
      const cacheHeroCenters = () => {
        const nb = nameEl?.getBoundingClientRect();
        if (nb) Object.assign(nameBox, { x: nb.left + scrollX, y: nb.top + scrollY, w: nb.width, h: nb.height });
        heroCenters = heroChars.map((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY };
        });
        heroRadius = (parseFloat(getComputedStyle(heroChars[0]).fontSize) || 120) * 1.15;
        cacheLead();
      };

      // On a first visit the laser opening has already engraved the name in
      // place; otherwise it arrives here. Either way it settles in strips.
      const engraved = nameEngraved.current;

      // The intro under the name decodes the same way: every character starts
      // as random ASCII and settles into place, left to right. Word widths
      // are pinned meanwhile, so the lines never reflow.
      const leadEls = gsap.utils.toArray<HTMLElement>(".lead-word");
      const leadFinal = leadEls.map((el) => el.textContent ?? "");
      const leadLen = leadFinal.reduce((n, w) => n + w.length, 0) || 1;
      // Read the whole line before writing widths to avoid a layout per word.
      const widths = leadEls.map(el => el.getBoundingClientRect().width);
      leadEls.forEach((el,i) => {
        el.style.width = `${widths[i]}px`;
        el.style.whiteSpace = "nowrap";
      });
      const decode = { t: 0 };
      let lastDecode = -1;
      const decodeStep = () => {
        const flick = Math.floor(decode.t * 26);
        if (flick === lastDecode) return;
        lastDecode = flick;
        let k = 0;
        leadEls.forEach((el, wi) => {
          const w = leadFinal[wi];
          let out = "";
          for (let c = 0; c < w.length; c++, k++) {
            const settles = 0.1 + (k / leadLen) * 0.8;
            out += decode.t >= settles ? w[c] : LEAD_NOISE[(Math.random() * LEAD_NOISE.length) | 0];
          }
          el.textContent = out;
        });
      };
      const settleLead = () => {
        leadEls.forEach((el, i) => {
          el.textContent = leadFinal[i];
          el.style.width = "";
          el.style.whiteSpace = "";
        });
      };
      decodeStep();

      // The name is cut into horizontal strips that slide into line (the same
      // move that closes the page at Hire Me). Strips are static copies laid
      // over the real letters, which stay hidden until the strips meet, then
      // take over so the live hover/breath effects keep working.
      const sliceName = (tl: gsap.core.Timeline, at: number, cracked: boolean) => {
        const host = nameEl?.querySelector<HTMLElement>(":scope > span");
        if (!nameEl || !host) return;
        const N = 6, offs = [-11, 8, -5, 12, -9, 6];
        nameEl.style.position = "relative";
        const strips = Array.from({ length: N }, (_, i) => {
          const s = document.createElement("span");
          s.setAttribute("aria-hidden", "true");
          s.className = "name-strip";
          s.style.clipPath = `inset(${(i * 100) / N}% -3% ${100 - ((i + 1) * 100) / N}% -3%)`;
          s.innerHTML = host.innerHTML.replace(/hero-char|opacity-0/g, "");
          return s;
        });
        tl.call(() => {
          strips.forEach((s) => s.querySelectorAll<HTMLElement>("span").forEach((c) => { c.style.opacity = "1"; c.style.transform = "none"; }));
          nameEl.append(...strips);
          host.style.visibility = "hidden";
        }, undefined, at);
        if (cracked) {
          // first visit: the engraved name is already in place, so it cracks
          // apart for a moment and snaps back together
          tl.to(strips, { xPercent: (i) => offs[i] * 0.6, duration: 0.16, ease: "power2.out" }, at + 0.02);
          tl.to(strips, { xPercent: 0, duration: 0.8, ease: "power4.out", stagger: { each: 0.04, from: "center" } }, at + 0.2);
        } else {
          tl.fromTo(strips, { xPercent: (i) => offs[i], opacity: 0 },
            { xPercent: 0, opacity: 1, duration: 0.95, ease: "power4.out", stagger: { each: 0.05, from: "center" } }, at);
        }
        tl.call(() => { host.style.visibility = ""; strips.forEach((s) => s.remove()); }, undefined, at + 1.15);
      };

      // the stat numbers' real text is kept in data-final, so a remount mid-count
      // never takes a half-counted number as its target
      const statCounts = gsap.utils.toArray<HTMLElement>(".stat-count");
      statCounts.forEach((el) => { el.dataset.final ??= el.textContent ?? ""; });


      const heroTl = gsap.timeline({ defaults: { ease: EASE.out } });
      // The nav arrives like a scroll: rolled shut in the centre, it unrolls
      // to both edges between two lit rollers, the links appearing as the
      // rollers pass them, then the bar flashes once. Web Animations on
      // transform/opacity only, so it runs on the compositor and stays smooth
      // even while the page is still busy loading.
      const navEl = document.querySelector<HTMLElement>("nav[aria-label='Primary']");
      navEl?.classList.add("nav-intro");
      const navAnims: Animation[] = [];
      let navTimer = 0;
      const navDone = () => {
        window.clearTimeout(navTimer);
        navEl?.classList.remove("nav-intro");
        navAnims.forEach((an) => an.cancel());
        navAnims.length = 0;
      };
      // After the laser opening the loader's paper lifts from the bottom up
      // and only uncovers the nav strip at the very end, so wait for it;
      // without the opening, let the first busy frames of the load pass.
      const navDelay = engraved ? 490 : 120;
      const startNav = () => {
        if (!navEl) return;
        const D = 840, W = window.innerWidth;
        const ease = "cubic-bezier(0.77, 0, 0.18, 1)";
        const fx = (s: string) => navEl.querySelector<HTMLElement>(s);
        const roll = fx(".nav-roll"), rl = fx(".nav-roller--l"), rr = fx(".nav-roller--r"), flash = fx(".nav-flash");
        if (roll) navAnims.push(roll.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: D, easing: ease, fill: "forwards" }));
        ([[rl, -1], [rr, 1]] as const).forEach(([el, side]) => {
          if (!el) return;
          navAnims.push(el.animate([{ transform: "translateX(0)" }, { transform: `translateX(${(side * W) / 2}px)` }], { duration: D, easing: ease, fill: "forwards" }));
          navAnims.push(el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: D, fill: "forwards" }));
        });
        navEl.querySelectorAll<HTMLElement>("a, .nav-chapter, .menu-btn").forEach((el) => {
          const r = el.getBoundingClientRect();
          if (!r.width) return;
          const dist = Math.min(1, Math.abs(r.left + r.width / 2 - W / 2) / (W / 2));
          navAnims.push(el.animate([{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }],
            { duration: 420, delay: D * (0.2 + dist * 0.55), easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "both" }));
        });
        if (flash) navAnims.push(flash.animate([{ opacity: 0 }, { opacity: 0.16, offset: 0.2 }, { opacity: 0 }], { duration: 650, delay: D - 60, easing: "ease-out", fill: "both" }));
        navTimer = window.setTimeout(navDone, D + 750);
      };
      if (navEl && typeof navEl.animate === "function") navTimer = window.setTimeout(startNav, navDelay);
      else navDone();
      // The orbit draws from the same point where the bead comes to rest.
      // Its pen, the annotated arrow and the stars share the entrance clock.
      const orbit = document.querySelector<SVGPathElement>(".orbit-line")!;
      const tip = document.querySelector<SVGCircleElement>(".orbit-tip")!;
      const orbitLength = orbit.getTotalLength();
      const pen = { draw: 0, scroll: 0 };
      const positionTip = () => {
        const point = orbit.getPointAtLength(((pen.draw + pen.scroll) % 1) * orbitLength);
        tip.setAttribute("cx", String(point.x));
        tip.setAttribute("cy", String(point.y));
      };
      const arrive = engraved ? 0.3 : 0;
      const stamp = document.querySelector<HTMLElement>(".hero-stamp");
      if (stamp?.dataset.earlyPortrait) {
        delete stamp.dataset.earlyPortrait;
        heroTl.set(".cover-orbit", { opacity: 1 }, 0);
      } else {
        heroTl.fromTo(".cover-disc", { scale: 0.18, yPercent: 25 },
          { scale: 1, yPercent: 0, duration: 0.96, ease: "power4.out" }, arrive)
        .fromTo(".hero-stamp", { yPercent: 9, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.92, ease: EASE.out }, arrive);
      }
      heroTl.fromTo(tip, { opacity: 0 }, { opacity: 1, duration: 0.18 }, arrive + 0.12)
        .set(orbit, { strokeDasharray: "1 1", strokeDashoffset: 1 }, 0)
        .to(pen, { draw: 1, duration: 1.15, ease: "power2.inOut", onUpdate: () => {
          orbit.style.strokeDashoffset = String(1 - pen.draw);
          positionTip();
        } }, arrive + 0.12)
        .fromTo(".hero-reveal-hint", { y: 6, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.38, clearProps: "opacity,transform" }, arrive + 1.42);
      heroTl.fromTo(".hero-kicker", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: DUR.base }, 0);
      heroTl.set(heroChars, { yPercent: 0, opacity: 1 }, 0);
      sliceName(heroTl, engraved ? 0.48 : 0.05, engraved);
      heroTl
        .fromTo(".hero-lead", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: DUR.base }, 0.45)
        .to(decode, { t: 1, duration: 0.94, ease: "none", onUpdate: decodeStep, onComplete: settleLead }, 0.45)
        // the numbers rise out of their rule, like the letters of the name
        .fromTo(".hero-stats", { opacity: 0 }, { opacity: 1, duration: DUR.fast }, 0.55)
        .fromTo(".stat-num > span", { yPercent: 105 }, { yPercent: 0, duration: DUR.base, stagger: STAGGER.loose }, 0.55)
        .fromTo(".hero-cta", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: DUR.base }, 0.7)
        .call(cacheHeroCenters, [], 1.52)
        // one breath through the letters, so the name reads as alive before
        // anyone touches it (and on phones, where nobody can hover)
        .to(heroState, { breath: 1, duration: 0.45, ease: EASE.ambient, yoyo: true, repeat: 1, stagger: 0.05 }, 1.1);

      // Count on the same clock as the reveal. A delayed tween would otherwise
      // flash the final figure for a frame before the first update.
      statCounts.forEach((el, i) => {
        const final = el.dataset.final!;
        const parts = final.match(/^(\D*)([\d,]+(?:\.\d+)?)(.*)$/);
        if (!parts) return;
        const [, prefix, digits, suffix] = parts;
        const format = new Intl.NumberFormat("en-US", { maximumFractionDigits: digits.includes(".") ? 1 : 0 });
        const count = { value: 0 };
        const render = () => {
          const text = prefix + format.format(count.value) + suffix;
          if (el.textContent !== text) el.textContent = text;
        };
        render();
        heroTl.to(count, {
          value: Number(digits.replace(/,/g, "")), duration: 1.15, ease: "power2.out",
          onUpdate: render, onComplete: () => { el.textContent = final; },
        }, 0.55 + i * STAGGER.loose);
      });

      const finePointer = window.matchMedia("(pointer: fine)").matches;
      let hasPointer = false;
      let hx = -1e5;
      let hy = -1e5;
      const onHeroPointer = (e: PointerEvent) => {
        hx = e.clientX + scrollX;
        hy = e.clientY + scrollY;
        if (!hasPointer) {
          lx = prevX = hx;
          ly = prevY = hy;
          hasPointer = true;
        }
      };
      if (finePointer) window.addEventListener("pointermove", onHeroPointer, { passive: true });

      // Tagline: a small ripple through the letters, from wherever the
      // pointer comes in. Once after the entrance (so phones see it too),
      // then on hover.
      const tagEl = document.querySelector<HTMLElement>(".hero-kicker");
      const tagChars = gsap.utils.toArray<HTMLElement>(".tag-char");
      let ripple: gsap.core.Tween | null = null;
      const rippleTag = (from: number) => {
        if (ripple?.isActive()) return;
        ripple = gsap.fromTo(tagChars, { y: 0, color: "#00B4D8" }, {
          y: -3, color: "#f5f0e8", duration: 0.2, ease: "sine.out", yoyo: true, repeat: 1,
          stagger: { each: 0.025, from },
        });
      };
      heroTl.call(() => rippleTag(0), [], 1.35);
      const onTagEnter = (e: PointerEvent) => {
        const r = tagEl?.getBoundingClientRect();
        if (!r) return;
        rippleTag(Math.round(((e.clientX - r.left) / r.width) * (tagChars.length - 1)));
      };
      if (finePointer) tagEl?.addEventListener("pointerenter", onTagEnter);

      // Intro: a soft spotlight follows the pointer across the words. The
      // ones nearest it brighten and lift a hair, then ease back when it
      // moves on. Positions are cached with the letter centres.
      const leadTick = () => {
        if (document.hidden || heroThin >= 1) return;
        for (const w of leadWords) {
          // distance squashed vertically, so the light spreads along a line
          const d = Math.hypot(hx - w.cx, (hy - w.cy) * 1.8);
          const t0 = Math.max(0, 1 - d / 150);
          const t = t0 * t0 * (3 - 2 * t0);
          const to = w.base + (1 - w.base) * t;
          const ty = -2.5 * t;
          if (w.o === to && w.y === ty) continue; // settled: no writes
          const close = Math.abs(to - w.o) < 0.004 && Math.abs(ty - w.y) < 0.05;
          w.o = close ? to : w.o + (to - w.o) * 0.16;
          w.y = close ? ty : w.y + (ty - w.y) * 0.16;
          w.el.style.opacity = w.o.toFixed(3);
          w.el.style.transform = `translate3d(0, ${w.y.toFixed(2)}px, 0)`;
        }
      };
      if (finePointer) gsap.ticker.add(leadTick);

      let heroThin = 0; // 0 at the top of the page, 1 once the hero has left
      const heroST = ScrollTrigger.create({
        trigger: ".cover-sequence",
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          heroThin = self.progress;
          pen.scroll = heroThin * 0.36;
          positionTip();
        },
      });

      const heroTick = () => {
        if (document.hidden || heroThin >= 1 || !heroCenters.length) return;
        for (let i = 0; i < heroChars.length; i++) {
          const st = heroState[i];
          let near = 0;
          if (finePointer) {
            const c = heroCenters[i];
            const t = Math.max(0, 1 - Math.hypot(hx - c.x, hy - c.y) / heroRadius);
            near = t * t * (3 - 2 * t);
          }
          const lift = Math.max(near, st.breath * 0.8);
          const tw = 75 + 17 * lift;
          const tg = 760 + 40 * lift - 300 * heroThin;
          const nw = st.w + (tw - st.w) * 0.16;
          const ng = st.g + (tg - st.g) * 0.2;
          // Only touch the page when something visibly changed: an idle hero
          // costs nothing per frame.
          if (Math.abs(nw - st.w) > 0.05 || Math.abs(ng - st.g) > 0.5) {
            st.w = nw;
            st.g = ng;
            heroChars[i].style.fontVariationSettings = `"wdth" ${nw.toFixed(1)}, "wght" ${ng.toFixed(0)}`;
          }
        }
      };
      gsap.ticker.add(heroTick);

      // Water drop: hovering the name puts a drop of water under the pointer
      // that magnifies the letters beneath it. It trails the pointer, swells
      // and stretches the way you move (so it drags, a little sticky), and
      // dries up when you leave. The filter is only attached while it's there.
      const liquid = document.getElementById("hero-liquid");
      const lens = liquid?.querySelector("feImage");
      const disp = liquid?.querySelector("feDisplacementMap");
      if (lens && finePointer) lens.setAttribute("href", getLensMap());
      let wet = 0;
      let lx = hx;
      let ly = hy;
      let prevX = hx;
      let prevY = hy;
      let sx = 0; // smoothed speed, per axis
      let sy = 0;
      let wetOn = false;
      const liquidTick = () => {
        if (document.hidden || (heroThin >= 1 && !wetOn)) return;
        if (!nameEl || !lens || !disp || !nameBox.w) return;
        const vx = Math.abs(hx - prevX);
        const vy = Math.abs(hy - prevY);
        prevX = hx;
        prevY = hy;
        sx += (Math.min(vx, 60) - sx) * 0.15;
        sy += (Math.min(vy, 60) - sy) * 0.15;
        const pad = heroRadius * 0.3;
        const over = hx > nameBox.x - pad && hx < nameBox.x + nameBox.w + pad && hy > nameBox.y - pad && hy < nameBox.y + nameBox.h + pad;
        const target = over && heroThin < 0.5 ? 0.6 + 0.4 * Math.min(1, (sx + sy) / 30) : 0;
        wet += (target - wet) * (target > wet ? 0.18 : 0.08);
        lx += (hx - lx) * 0.22; // trails the pointer, like a drag through liquid
        ly += (hy - ly) * 0.22;
        if (wet < 0.01) {
          if (wetOn) {
            nameEl.style.filter = "";
            wetOn = false;
          }
          return;
        }
        if (!wetOn) {
          nameEl.style.filter = "url(#hero-liquid)";
          wetOn = true;
        }
        const r = heroRadius * 0.62 * (0.55 + 0.45 * wet);
        const w = r * 2 * (1 + sx / 45);
        const h = r * 2 * (1 + sy / 45);
        lens.setAttribute("x", (lx - nameBox.x - w / 2).toFixed(1));
        lens.setAttribute("y", (ly - nameBox.y - h / 2).toFixed(1));
        lens.setAttribute("width", w.toFixed(1));
        lens.setAttribute("height", h.toFixed(1));
        disp.setAttribute("scale", (wet * r * 0.55).toFixed(1));
      };
      if (finePointer) gsap.ticker.add(liquidTick);

      const remeasure = gsap.delayedCall(0.2, cacheHeroCenters).pause();
      const onHeroResize = () => { remeasure.restart(true); };
      window.addEventListener("resize", onHeroResize);
      const heroCleanup = () => {
        window.removeEventListener("pointermove", onHeroPointer);
        window.removeEventListener("resize", onHeroResize);
        remeasure.kill();
        heroChars.forEach(el => el.style.removeProperty("font-variation-settings"));
        gsap.ticker.remove(heroTick);
        gsap.ticker.remove(liquidTick);
        gsap.ticker.remove(leadTick);
        tagEl?.removeEventListener("pointerenter", onTagEnter);
        ripple?.kill();
        settleLead();
        if (nameEl) nameEl.style.filter = "";
        heroST.kill();
        heroTl.kill();
        navDone();
        // an interrupted intro must not leave the name hidden under its strips
        // or a stat frozen mid-count
        nameEl?.querySelectorAll(".name-strip").forEach((s) => s.remove());
        nameEl?.querySelector<HTMLElement>(":scope > span")?.style.removeProperty("visibility");
        statCounts.forEach((el) => { el.textContent = el.dataset.final ?? el.textContent; });
      };
    return heroCleanup;
  }, [intro]);
}
