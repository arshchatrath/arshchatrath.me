import { useEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EASE, DUR, STAGGER, prefersReducedMotion } from "@/lib/motion";
import { SplitText } from "gsap/SplitText";
import { projectTop } from "../workLayout";
import { fieldState } from "@/gl/fieldState";
gsap.registerPlugin(ScrollTrigger, SplitText);

export function useSectionAnimations(pageReady: boolean, containerRef: RefObject<HTMLDivElement | null>, skewables: RefObject<HTMLElement[]>) {
  // ── All GSAP animations ───────────────────────────────────────────────────
  useEffect(() => {
    if (!pageReady) return;
    const media = gsap.matchMedia();
    media.add({ always: "all", reduced: "(prefers-reduced-motion: reduce)" }, ctx => {
      const reduced = ctx.conditions?.reduced;
      // Follow the first pullback and the midpoint of each curved page edge.
      const nav = document.querySelector<HTMLElement>("nav[aria-label='Primary']");
      if (nav) gsap.utils.toArray<HTMLElement>(".paper").forEach((paper) => {
        const before = paper.previousElementSibling?.classList.contains("ink-break") ? paper.previousElementSibling : null;
        const after = paper.nextElementSibling?.classList.contains("ink-break") ? paper.nextElementSibling : null;
        const opening = paper.previousElementSibling?.classList.contains("cover-sequence") ? paper.previousElementSibling : null;
        ScrollTrigger.create({
          trigger: reduced ? paper : before ?? opening ?? paper,
          start: reduced ? "top 40px" : before?.classList.contains("portrait-break") ? "bottom 110%" : before ? "center 40px" : opening ? "bottom 160%" : "top 60px",
          endTrigger: reduced ? paper : after ?? paper, end: !reduced && after ? "center 40px" : "bottom 60px",
          onToggle: (self) => {
            nav.classList.toggle("nav--paper", self.isActive);
            document.documentElement.classList.toggle("on-paper", self.isActive);
          },
        });
      });
      return () => {
        nav?.classList.remove("nav--paper");
        document.documentElement.classList.remove("on-paper");
      };
    });
    return () => media.revert();
  }, [pageReady]);

  useEffect(() => {
    if (!containerRef.current) return;
    if (!pageReady) return;

    // Sections that lean with scroll velocity. Cheap, and it's what makes the
    // page feel like it has mass rather than snapping between states.
    skewables.current = gsap.utils.toArray<HTMLElement>(".skewable");

    // Reduced motion: reveal everything at rest instead of animating it in.
    // Without this, every `.opacity-0` element stays invisible forever.
    if (prefersReducedMotion()) {
      // Reveal content only. A blanket reveal also un-hid the FAQ cards'
      // folded/unfolded text (overlapping), which is meant to stay hidden.
      const root = containerRef.current;
      const content = gsap.utils
        .toArray<HTMLElement>(root.querySelectorAll(".opacity-0, .hire-w0, .hire-w1, .hire-w2"))
        .filter((el) => !el.parentElement?.closest(".faq-card"));
      gsap.set(content, { opacity: 1 });
      gsap.set(".venn-ink", { opacity: 1 });
      return;
    }

    const context = gsap.context((self) => {
      // Group effects by their real trigger. Offscreen panels keep their final
      // geometry, but allocate timelines only once they are within one screen.
      const pending = new Map<Element, Array<() => void>>();
      const nearby = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const tasks = pending.get(entry.target);
          if (!tasks) continue;
          nearby.unobserve(entry.target);
          pending.delete(entry.target);
          self.add(() => { tasks.forEach(start => start()); });
        }
      }, { rootMargin: "100% 0px" });
      const near = (target: Element | string, setup: () => void) => {
        const el = typeof target === "string" ? containerRef.current?.querySelector(target) : target;
        if (!el) return;
        if (!pending.has(el)) {
          pending.set(el, []);
          nearby.observe(el);
        }
        pending.get(el)!.push(setup);
      };
      const listeners: Array<() => void> = [];
      const listen = (el: Element, event: string, handler: EventListener) => {
        el.addEventListener(event, handler);
        listeners.push(() => el.removeEventListener(event, handler));
      };
      // ── Section headings: masked per-line reveal ────────────────────────────
      // SplitText with autoSplit re-splits on resize, so lines stay correct when
      // the layout reflows. This replaces the old whole-block fade.
      const splits: SplitText[] = [];
      document.querySelectorAll<HTMLElement>(".reveal-heading").forEach(el => {
        near(el, () => {
          const split = SplitText.create(el, {
            type: "lines",
            mask: "lines",
            aria: "none",
            linesClass: "reveal-line",
            autoSplit: true,
            onSplit(self) {
              return gsap.from(self.lines, {
                yPercent: 115,
                rotate: 2,
                duration: DUR.slow,
                ease: EASE.out,
                stagger: STAGGER.base,
                scrollTrigger: { trigger: el.closest(".reveal-wrap") ?? el, start: "top 85%" },
              });
            },
          });
          splits.push(split);
        });
      });

      // Body copy gets the same grammar, one notch quieter.
      document.querySelectorAll<HTMLElement>(".reveal-copy").forEach(el => {
        near(el, () => {
          const split = SplitText.create(el, {
            type: "lines",
            mask: "lines",
            aria: "none",
            autoSplit: true,
            onSplit(self) {
              return gsap.from(self.lines, {
                yPercent: 100,
                opacity: 0,
                duration: DUR.base,
                ease: EASE.out,
                stagger: STAGGER.tight,
                scrollTrigger: { trigger: el, start: "top 88%" },
              });
            },
          });
          splits.push(split);
        });
      });

      near("#about", () => {
        // ── SECTION 2: Hello I'm Arsh ───────────────────────────────────────────
        // the text sits on the right now, so it slides in from the right
        gsap.fromTo(".about-left",
          { opacity: 0, x: 50 },
          { opacity: 1, x: 0, duration: 0.9, scrollTrigger: { trigger: ".about-section", start: "top 70%" } }
        );
        // Polaroid bounce
        gsap.fromTo(".about-right",
          { opacity: 0, y: 64, rotate: -4, scale: 0.93 },
          { opacity: 1, y: 0, rotate: 0, scale: 1, ease: "power2.out", scrollTrigger: { trigger: ".about-section", start: "top 95%", end: "top 36%", scrub: 0.28 } }
        );
        // Journey lines: left border grows then text fades in
        document.querySelectorAll<HTMLElement>(".journey-line").forEach((el, i) => {
          const border = el.querySelector<HTMLElement>(".jl-border");
          const tl = gsap.timeline({ scrollTrigger: { trigger: ".journey-lines", start: "top 80%" }, delay: i * 0.22 });
          if (border) tl.fromTo(border, { scaleY: 0, transformOrigin: "top center" }, { scaleY: 1, duration: 0.35, ease: "power2.out" });
          tl.fromTo(el.querySelector(".jl-text"), { opacity: 0, x: -18 }, { opacity: 1, x: 0, duration: 0.45, ease: "power2.out" }, "-=0.1");
        });
        // About paragraph: every word starts dim and lights up as you scroll past
        // it, pacing the read. Scrubbed, so it dims again if you scroll back.
        gsap.utils.toArray<HTMLElement>(".scrub-words").forEach((el) => {
          const split = SplitText.create(el, { type: "words", aria: "none" });
          splits.push(split);
          gsap.fromTo(split.words, { opacity: 0.5 }, {
            opacity: 1, ease: "none", stagger: 0.1,
            scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 65%", scrub: 0.45 },
          });
        });
        // About: the photo drifts slowly, the city panels faster (inset parallax)
        gsap.fromTo(".about-photo", { y: 24 }, { y: -24, ease: "none",
          scrollTrigger: { trigger: ".about-section", start: "top bottom", end: "bottom top", scrub: 1 } });
        // Each panel moves with its caption (the column), so it never slides
        // over the city name. Phones skip it.
        if (window.matchMedia("(min-width: 768px)").matches) gsap.utils.toArray<HTMLElement>(".about-inset").forEach((el, i) => {
          // yPercent, so it stacks with the column's own fade-up (which tweens y)
          const d = 6 + i * 4;
          gsap.fromTo(el.parentElement, { yPercent: d }, { yPercent: -d, ease: "none",
            scrollTrigger: { trigger: ".journey-map", start: "top bottom", end: "bottom top", scrub: 1 } });
        });
        // ── Journey path drawn on scroll, with a travelling marker ──────────────
        const path = document.querySelector<SVGPathElement>(".journey-path");
        const marker = document.querySelector<SVGCircleElement>(".journey-dot");
        if (path) {
          path.style.animation = "none";
          const len = path.getTotalLength();
          gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
          gsap.to(path, {
            strokeDashoffset: 0,
            ease: "none",
            scrollTrigger: {
              trigger: ".journey-map",
              start: "top 85%",
              end: "bottom 60%",
              scrub: 0.8,
              onUpdate: (self) => {
                if (!marker) return;
                const pt = path.getPointAtLength(len * self.progress);
                gsap.set(marker, { attr: { cx: pt.x, cy: pt.y }, opacity: self.progress > 0.02 ? 1 : 0 });
              },
            },
          });
        }
      });

      near(".story", () => {
        // ── SECTION 3: PM Questions ─────────────────────────────────────────────
        gsap.fromTo(".monkey-left",
          { opacity: 0, x: -60, scale: 0.85, rotation: -3 },
          { opacity: 1, x: 0, scale: 1, rotation: 0, duration: 1, ease: "power3.out",
            scrollTrigger: { trigger: ".pm-section", start: "top 70%" } }
        );
        document.querySelectorAll<HTMLElement>(".pm-question").forEach((el, i) => {
          gsap.fromTo(el,
            { opacity: 0, x: 40 },
            { opacity: 1, x: 0, duration: 0.55, delay: i * 0.12,
              scrollTrigger: { trigger: ".pm-section", start: "top 70%" } }
          );
          listen(el, "mouseenter", () => { gsap.to(el, { x: 8, duration: 0.2, ease: "power2.out" }); });
          listen(el, "mouseleave", () => { gsap.to(el, { x: 0, duration: 0.35, ease: "power3.out" }); });
        });

        // ── SECTION 4: Realizations ─────────────────────────────────────────────
        gsap.fromTo(".monkey-right",
          { opacity: 0, x: 60, scale: 0.85, rotation: 3 },
          { opacity: 1, x: 0, scale: 1, rotation: 0, duration: 1, ease: "power3.out",
            scrollTrigger: { trigger: ".realize-section", start: "top 70%" } }
        );
        document.querySelectorAll<HTMLElement>(".realization").forEach((el, i) => {
          gsap.fromTo(el,
            { opacity: 0, x: -40 },
            { opacity: 1, x: 0, duration: 0.55, delay: i * 0.12,
              scrollTrigger: { trigger: ".realize-section", start: "top 70%" } }
          );
          listen(el, "mouseenter", () => { gsap.to(el, { x: -8, duration: 0.2, ease: "power2.out" }); });
          listen(el, "mouseleave", () => { gsap.to(el, { x: 0, duration: 0.35, ease: "power3.out" }); });
        });
        gsap.fromTo(".proof-callout",
          { opacity: 0, y: 30 },
          { opacity: 1, y: 0, duration: 0.8, scrollTrigger: { trigger: ".proof-callout", start: "top 80%" } }
        );
      });

      // ── SECTION 5: the work deck ────────────────────────────────────────────
      // Panels are stacked with CSS sticky; this only reveals them and keeps the
      // category rail in step with whichever discipline you're reading.
      gsap.utils.toArray<HTMLElement>(".work-card").forEach((card) => {
        near(card, () => {
          const at = (fraction: number) => () => projectTop(card) - window.innerHeight * fraction;
          const banner = card.querySelector("img");
          if (banner) gsap.fromTo(banner, { scale: 0.8 }, {
            scale: 1, ease: "none",
            scrollTrigger: { trigger: card, start: at(1), end: at(.68), scrub: true },
          });
          // Enters tilted back like a page lying on a desk and flattens as it
          // rises; scrubbed, so it tracks the scroll in both directions.
          gsap.fromTo(card,
            { opacity: 0, y: () => Math.min(75, innerHeight * .08), rotateX: () => innerWidth < 850 || innerHeight < 650 ? 9 : 20, transformPerspective: 1400, transformOrigin: "50% 100%" },
            { opacity: 1, y: 0, rotateX: 0, ease: "none",
              scrollTrigger: { trigger: card, start: at(1), end: at(.78), scrub: .28, invalidateOnRefresh: true } }
          );
          // Then a beat, then the captions land one at a time, Result last.
          const caps = card.querySelectorAll<HTMLElement>(".work-cap");
          const result = card.querySelector<HTMLElement>(".work-result");
          gsap.set(caps, { opacity: 0, y: 14, clipPath: "inset(0 100% 0 0)" });
          const capTl = gsap.timeline({ scrollTrigger: { trigger: card, start: at(.78), once: true } });
          // clearProps drops the clip once each lands, or it would crop Result's glow
          capTl.to(caps, { opacity: 1, y: 0, clipPath: "inset(0 0% 0 0)", duration: 0.55, ease: EASE.out, stagger: 0.09, delay: 0.15, clearProps: "clipPath,transform" });
          if (result) {
            const landed = 0.15 + Array.from(caps).indexOf(result) * 0.09 + 0.55;
            capTl.fromTo(result,
              { boxShadow: "0 0 0px rgba(0,180,216,0)" },
              { boxShadow: "0 0 32px rgba(0,180,216,0.38)", duration: 0.35, yoyo: true, repeat: 1, ease: "power2.out" },
              landed);
          }

        });
      });

      const railItems = gsap.utils.toArray<HTMLElement>(".cat-item");
      const setActiveCat = (cat: string | null) => {
        railItems.forEach((item) => {
          const on = item.dataset.cat === cat;
          item.querySelector(".cat-dot")?.classList.toggle("bg-[#00B4D8]", on);
          item.querySelector(".cat-dot")?.classList.toggle("bg-[#00B4D8]/30", !on);
          const name = item.querySelector(".cat-name");
          name?.classList.toggle("text-[#00B4D8]", on);
          name?.classList.toggle("text-[#f5f0e8]/55", !on);
          item.querySelector(".cat-blurb")?.classList.toggle("text-[#f5f0e8]/55", on);
          item.querySelector(".cat-blurb")?.classList.toggle("text-[#f5f0e8]/55", !on);
        });
      };
      gsap.utils.toArray<HTMLElement>(".work-card").forEach((card) => {
        near(card, () => {
          ScrollTrigger.create({
            trigger: card,
            start: () => projectTop(card) - innerHeight * .6,
            end: () => projectTop(card) + card.offsetHeight - innerHeight * .4,
            onToggle: (self) => { if (self.isActive) setActiveCat(card.dataset.cat ?? null); },
          });
        });
      });
      near("#xfactor", () => {
        // ── SECTION 6: Venn diagram ─────────────────────────────────────────────
        // Each painted circle blooms open from its centre, the way a wash
        // spreads on wet paper; labels and guides settle in after.
        const vennTl = gsap.timeline({ scrollTrigger: { trigger: ".venn-section", start: "top 65%" } });
        vennTl
          .fromTo(".venn-ink",
            { opacity: 0, clipPath: "circle(8% at 50% 50%)" },
            { opacity: 1, clipPath: "circle(72% at 50% 50%)", duration: 1.8, ease: "power3.out", stagger: 0.35 })
          .fromTo(".venn-x", { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "power1.out" }, "-=0.9")
          .fromTo(".venn-guide", { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.1 }, "-=0.9")
          .fromTo(".venn-label",
            { opacity: 0, y: 8 },
            { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.12 }, "<");

        // The three skills drift together as you scroll in, so the overlap forms
        // while you read (scrubbed, with lag so it glides rather than tracks).
        const meet = { trigger: ".venn-section", start: "top 85%", end: "top 25%", scrub: 1.5 };
        gsap.fromTo(".venn-g1", { x: -26, y: -16 }, { x: 0, y: 0, ease: "none", scrollTrigger: meet });
        gsap.fromTo(".venn-g2", { x: 26, y: -16 }, { x: 0, y: 0, ease: "none", scrollTrigger: meet });
        gsap.fromTo(".venn-g3", { y: 30 }, { y: 0, ease: "none", scrollTrigger: meet });

        // Photo drifts slightly against the scroll; trait cards rise in turn
        gsap.fromTo(".xf-photo", { yPercent: 5 }, { yPercent: -4, ease: "none", scrollTrigger: { trigger: ".venn-section", start: "top bottom", end: "bottom top", scrub: true } });
        gsap.fromTo(".xf-card",
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 1, ease: "power3.out", stagger: 0.12,
            scrollTrigger: { trigger: ".xf-cards", start: "top 90%" } });

        const arrowPath = document.querySelector<SVGPathElement>(".venn-arrow");
        if (arrowPath) {
          const len = arrowPath.getTotalLength();
          gsap.set(arrowPath, { strokeDasharray: len, strokeDashoffset: len });
          gsap.to(arrowPath, {
            strokeDashoffset: 0, duration: 1.4, ease: "power2.out",
            scrollTrigger: { trigger: ".venn-section", start: "top 55%" }
          });
        }
        // ── Venn: parallax to pointer, isolate a lobe on hover ──────────────────
        const vennSvg = document.querySelector<SVGSVGElement>(".venn-svg");
        if (vennSvg) {
          const circles = [".venn-c1", ".venn-c2", ".venn-c3"].map((sel) =>
            vennSvg.querySelector<SVGCircleElement>(sel),
          );
          const onVennMove = (e: MouseEvent) => {
            const r = vennSvg.getBoundingClientRect();
            const dx = (e.clientX - r.left) / r.width - 0.5;
            const dy = (e.clientY - r.top) / r.height - 0.5;
            circles.forEach((c, i) => {
              if (!c) return;
              const depth = 8 + i * 5;
              gsap.to(c, { x: dx * depth, y: dy * depth, duration: 0.7, ease: EASE.out, overwrite: "auto" });
            });
          };
          const onVennLeave = () => {
            circles.forEach((c) => c && gsap.to(c, { x: 0, y: 0, duration: 0.9, ease: EASE.out }));
          };
          listen(vennSvg, "mousemove", onVennMove as EventListener);
          listen(vennSvg, "mouseleave", onVennLeave);

          vennSvg.querySelectorAll<SVGTextElement>(".venn-label").forEach((labelEl, i) => {
            listen(labelEl, "mouseenter", () => {
              circles.forEach((c, j) => c && gsap.to(c, { opacity: j === i ? 1 : 0.25, duration: 0.3 }));
            });
            listen(labelEl, "mouseleave", () => {
              circles.forEach((c) => c && gsap.to(c, { opacity: 1, duration: 0.4 }));
            });
          });
        }
      });

      near("#hire", () => {
        // ── SECTION 7: Hire Me ──────────────────────────────────────────────────
        // The hero name comes back in strips, holds for a beat, splits apart,
        // and HIRE ME <3 flips up in its place.
        const hireTl = gsap.timeline({ scrollTrigger: { trigger: ".hire-section", start: "top 70%" } });
        const slices = gsap.utils.toArray<HTMLElement>(".hire-slice");
        if (slices.length) {
          const offs = [-16, 12, -9, 18, -13];
          hireTl
            .fromTo(slices,
              { xPercent: (i) => offs[i % offs.length], opacity: 0 },
              { xPercent: 0, opacity: 1, duration: 0.75, ease: "power3.out", stagger: 0.06 })
            .to(slices, { xPercent: (i) => (i % 2 ? 1 : -1) * 24, opacity: 0, duration: 0.45, ease: "power2.in", stagger: 0.04 }, "+=0.55");
        }
        hireTl.fromTo([".hire-w0", ".hire-w1", ".hire-w2"],
          { rotateX: 90, opacity: 0, transformPerspective: 1200, transformOrigin: "bottom center" },
          { rotateX: 0, opacity: 1, stagger: 0.28, duration: 0.9, ease: "power3.out" },
          slices.length ? "-=0.2" : 0
        );
        // Parallax (0.4 ratio — more pronounced)
        const drift = () => (window.innerWidth < 768 ? 28 : 130);
        gsap.to(".parallax-left",  { y: () => -drift(), scrollTrigger: { trigger: ".hire-section", start: "top bottom", end: "bottom top", scrub: 1.2, invalidateOnRefresh: true } });
        gsap.to(".parallax-right", { y: () =>  drift(), scrollTrigger: { trigger: ".hire-section", start: "top bottom", end: "bottom top", scrub: 1.2, invalidateOnRefresh: true } });

        // Contact details fade in. (They used to type out character by character,
        // which meant the phone and email were absent from the DOM until scrolled to.)
        gsap.fromTo([".contact-phone", ".contact-email"],
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.5, stagger: 0.15,
            scrollTrigger: { trigger: ".hire-section", start: "top 60%" } }
        );
      });


      // Photos unveil from the bottom edge while settling from 1.15 to 1.
      // The clip is dropped afterwards so drop shadows aren't cut off.
      gsap.utils.toArray<HTMLElement>(".clip-reveal").forEach((img) => {
        near(img, () => {
          gsap.fromTo(img,
            { clipPath: "inset(100% 0% 0% 0%)", scale: 1.15 },
            { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 1.3, ease: "power4.out", clearProps: "clipPath",
              scrollTrigger: { trigger: img, start: "top 85%", once: true } });
        });
      });

      // Work cards: a soft glow and a lit border follow the cursor (fine pointers)
      if (window.matchMedia("(pointer: fine)").matches) {
        gsap.utils.toArray<HTMLElement>(".work-card").forEach((card) => {
          listen(card, "pointermove", (e) => {
            const r = card.getBoundingClientRect();
            card.style.setProperty("--mx", `${(e as PointerEvent).clientX - r.left}px`);
            card.style.setProperty("--my", `${(e as PointerEvent).clientY - r.top}px`);
          });
        });
      }


      // ── Chapter readout in the nav ──────────────────────────────────────────
      // ponytail: read once; if a rotation flips the story layout the readout
      // keeps the old ranges until reload (cosmetic only)
      const storyHeld = !!document.querySelector(".story--pinned");
      const chapters: Array<[string, string]> = [
        [".hero-section", "intro"],
        [".about-section", "about"],
        // held story scene: its stages are scroll ranges (see .story-mark)
        [storyHeld ? ".story-mark-q" : ".pm-section", "questions"],
        [storyHeld ? ".story-mark-turn" : ".story-click", "the turn"],
        [storyHeld ? ".story-mark-l" : ".realize-section", "lessons"],
        [".work-section", "work"],
        [".venn-section", "x-factor"],
        [".faq-section", "faq"],
        [".hire-section", "contact"],
      ];
      const chapterEl = document.querySelector<HTMLElement>(".nav-chapter");
      chapters.forEach(([sel, label], i) => {
        const el = document.querySelector(sel);
        if (!el || !chapterEl) return;
        ScrollTrigger.create({
          trigger: el,
          start: "top 55%",
          end: "bottom 55%",
          onToggle: (self) => {
            if (!self.isActive) return;
            chapterEl.textContent = `${String(i + 1).padStart(2, "0")} / ${String(
              chapters.length,
            ).padStart(2, "0")} · ${label}`;
          },
        });
      });

      // ── Marquee driven by scroll velocity ───────────────────────────────────
      // A constant-speed marquee reads as dead. This one accelerates with the
      // scroll and reverses when you scroll back up.
      const tickers: Array<() => void> = [];
      const track = document.querySelector<HTMLElement>(".ticker-track");
      if (track) {
        track.style.animation = "none";
        const half = track.scrollWidth / 2 || 1;
        const wrap = gsap.utils.wrap(-half, 0);
        let x = 0;
        let onScreen = false;
        const seen = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; });
        seen.observe(track);
        listeners.push(() => seen.disconnect());
        const marquee = () => {
          if (!onScreen || document.hidden) return;
          const v = fieldState.velocity;
          const dir = v < -0.02 ? 1 : -1;
          x += dir * (0.5 + Math.abs(v) * 16);
          gsap.set(track, { x: wrap(x) });
        };
        gsap.ticker.add(marquee);
        tickers.push(marquee);
      }

      near("#faq", () => {
        // ── FAQ cards: deal in left to right ────────────────────────────────────
        gsap.fromTo(".faq-card",
          { opacity: 0, x: 80, rotateY: -28, transformPerspective: 1000, transformOrigin: "left center" },
          { opacity: 1, x: 0, rotateY: 0, duration: 0.75, ease: "power3.out",
            stagger: { each: 0.11, from: "start" },
            // drop the inline transform afterwards so the CSS hover lift can apply
            clearProps: "transform",
            scrollTrigger: { trigger: ".faq-section", start: "top 75%" } }
        );
      });

      // Background doodles drift against the scroll at slightly different
      // depths (transform only, so it stays on the compositor)
      gsap.utils.toArray<HTMLElement>(".doodle").forEach((el, i) => {
        near(el, () => {
          const d = 30 + (i % 3) * 22;
          gsap.fromTo(el, { y: d }, { y: -d, ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
        });
      });

      // ── Generic fade-up ─────────────────────────────────────────────────────
      document.querySelectorAll(".fade-up").forEach(el => {
        near(el, () => {
          gsap.fromTo(el,
            { opacity: 0, y: 40 },
            { opacity: 1, y: 0, duration: 0.75, scrollTrigger: { trigger: el, start: "top 82%" } }
          );
        });
      });

      // Images and webfonts land after this effect runs and shift every trigger's
      // start/end. Without a refresh the scrubbed sections can sit at the wrong
      // progress — which looks exactly like "the animation isn't running".
      let mounted = true;
      const refresh = () => { if (mounted) ScrollTrigger.refresh(); };
      window.addEventListener("load", refresh);
      if (document.fonts?.ready) document.fonts.ready.then(refresh);

      return () => {
        mounted = false;
        nearby.disconnect();
        pending.clear();
        listeners.forEach(remove => remove());
        window.removeEventListener("load", refresh);
        splits.forEach(sp => sp.revert());
        tickers.forEach(fn => gsap.ticker.remove(fn));
      };
    }, containerRef);
    return () => context.revert();
  }, [pageReady]);

}
