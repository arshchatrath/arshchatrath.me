import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const clamp = gsap.utils.clamp(0, 1);
const smooth = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};

/** The actual interactive portrait travels with the frame. There is no second
 * image to load, crossfade or synchronise at the handoff to the paper chapter. */
export default function CoverSequence({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const scene = host.current!;
    const pin = scene.querySelector<HTMLElement>(".cover-pin")!;
    const cover = pin.querySelector<HTMLElement>(".hero-section")!;
    const stage = pin.querySelector<HTMLElement>(".cover-stage")!;
    const art = pin.querySelector<HTMLElement>(".cover-art")!;
    const print = pin.querySelector<HTMLElement>(".cover-print")!;
    const copy = pin.querySelector<HTMLElement>(".cover-copy")!;
    const stats = pin.querySelector<HTMLElement>(".hero-stats");
    const signature = pin.querySelector<SVGSVGElement>(".cover-autograph")!;
    const strokes = [...signature.querySelectorAll("path")];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let top = 0, left = 0, height = 0, bottom = 0, dx = 0, dy = 0, scale = 1;
    let last = -1;

    function measure() {
      // On a short phone the entire cover, including the figures, must be
      // readable before pinning begins. Measure local untransformed boxes.
      const width = pin.clientWidth;
      const screen = Math.min(pin.offsetHeight, window.innerHeight);
      const excess = pin.offsetHeight - screen;
      const portrait = width <= 1050 && width <= screen;
      height = Math.min(screen * (portrait ? .44 : .54), width * (portrait ? .98 : .47), 625);
      left = (width - Math.min(width * .76, height * (portrait ? .86 : 1.13))) / 2;
      bottom = (screen - height) * .45;
      top = excess + screen - bottom - height;
      const target = height * 1.14;
      dx = width / 2 - stage.offsetLeft - art.offsetLeft - art.offsetWidth / 2;
      dy = top + height * .70 - stage.offsetTop - art.offsetTop - art.offsetHeight / 2;
      scale = target / art.offsetWidth;
      pin.style.top = -excess + "px";
      scene.style.setProperty("--frame-center", top + height / 2 + "px");
      scene.style.setProperty("--frame-height", height + "px");
      last = -1;
    }

    function draw(progress: number) {
      if (progress === last) return;
      if (last < 0 || (last > 0) !== (progress > 0)) pin.toggleAttribute("data-moving", progress > 0);
      last = progress;
      const zoom = smooth((progress - .045) / .79);
      const fade = 1 - smooth(progress / .275);
      const detail = 1 - smooth((progress - .08) / .48);
      const style = pin.style;
      // The halftone plate trails the portrait briefly, then registers flush.
      const crop = (z: number, radius: number) =>
        `inset(${top*z}px ${left*z}px ${bottom*z}px round ${radius}vmin)`;
      const curve = 16 * Math.sin(zoom * Math.PI);
      cover.style.clipPath = progress > 0 ? crop(zoom, curve) : "";
      print.style.clipPath = crop(smooth((progress - .125) / .71), curve);
      print.style.opacity = String(1 - smooth((zoom - .68) / .32));
      art.style.translate = `${dx * zoom}px ${dy * zoom}px`;
      art.style.scale = String(1 + (scale - 1) * zoom);
      if (copy.inert !== (fade < .15)) copy.inert = fade < .15;
      if (stats && stats.inert !== (fade < .15)) stats.inert = fade < .15;
      style.setProperty("--copy-opacity", String(fade));
      style.setProperty("--art-detail", String(detail));
      style.setProperty("--copy-shift", -70 * (1 - fade) + "px");
      style.setProperty("--type-shift", 23 * (1 - progress) + "vw");
      style.setProperty("--portrait-shade", String(.37 * zoom));
      signature.style.opacity = String(smooth((progress - .45) / .08));
      strokes.forEach((path, i) => {
        path.style.strokeDashoffset = String(1 - smooth((progress - (i ? .79 : .46)) / (i ? .17 : .4)));
      });
    }

    const context = gsap.matchMedia();
    context.add("(prefers-reduced-motion: no-preference)", () => {
      measure();
      const scroll = ScrollTrigger.create({
        trigger: scene,
        start: () => "top+=" + Math.max(0, pin.offsetHeight - window.innerHeight) + " top",
        end: "bottom bottom",
        onRefreshInit: measure,
        onRefresh: self => draw(self.progress),
        onUpdate: self => draw(self.progress),
      });
      draw(scroll.progress);
      const observer = new ResizeObserver(() => {
        if (reduced.matches) return;
        measure();
        scroll.refresh();
        draw(scroll.progress);
      });
      observer.observe(pin);
      return () => {
        observer.disconnect();
        draw(0);
        pin.style.top = "";
        copy.inert = false;
        if (stats) stats.inert = false;
      };
    });
    return () => context.revert();
  }, []);

  return (
    <div ref={host} className="cover-sequence">
      <div className="cover-pin">
        <div className="cover-type" aria-hidden="true">
          <div>Growth / Product / Growth / Product</div>
          <div>Chatrath / Arsh Chatrath / Arsh</div>
        </div>
        <div className="cover-print" aria-hidden="true" />
        {children}
        <svg className="cover-autograph" viewBox="0 0 520 290" aria-hidden="true"
          fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
          <path pathLength="1" d="M36 227C102 118 238 2 232 34C227 69 114 258 146 247C170 239 246 145 251 136L223 188Q281 111 283 143C291 149 331 112 327 119C300 129 301 140 319 149C342 160 280 185 292 159Q379 140 444 31C478 -30 366 108 345 166Q397 103 387 134C374 170 413 137 469 106"/>
          <path pathLength="1" d="M25 204Q175 133 486 81Q382 103 207 208Q313 165 478 141"/>
        </svg>
      </div>
    </div>
  );
}
