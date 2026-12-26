import { useEffect, useId, useRef, type ImgHTMLAttributes, type PointerEvent } from "react";
import { gsap } from "gsap";

export default function SplashPhoto({ className, ...photo }: ImgHTMLAttributes<HTMLImageElement>) {
  const id = useId().replace(/:/g, "");
  const layer = useRef<HTMLImageElement>(null);
  const timer = useRef<number>(0);
  const spreading = useRef(false);

  useEffect(() => {
    const image = layer.current!;
    return () => {
      clearTimeout(timer.current);
      gsap.killTweensOf(image);
    };
  }, []);

  function paint(event: PointerEvent<HTMLSpanElement>, enter: boolean) {
    // Touch browsers can synthesize a mouse enter after a tap. Let the
    // tap timer finish instead of starting a second, persistent wash.
    if (event.pointerType !== "touch" && !matchMedia("(any-hover:hover)").matches) return;
    if (!enter && !spreading.current) return;
    const image = layer.current!;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (!enter) {
      gsap.to(image, { "--x": x + "px", "--y": y + "px", duration: .28, overwrite: "auto" });
      return;
    }
    clearTimeout(timer.current);
    gsap.killTweensOf(image);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size = Math.hypot(rect.width, rect.height) * 3.2;
    gsap.set(image, { "--x": x + "px", "--y": y + "px", "--size": reduce ? size + "px" : "0px", opacity: 1 });
    spreading.current = !reduce;
    gsap.to(image, {
      "--size": size + "px", duration: reduce ? 0 : .95, ease: "power2.inOut",
      onComplete: () => { spreading.current = false; },
    });
    if (event.pointerType === "touch") timer.current = window.setTimeout(clear, 1450);
  }
  function clear() {
    spreading.current = false;
    const image = layer.current;
    if (!image) return;
    gsap.killTweensOf(image);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(image, { opacity: 0, "--size": "0px", duration: reduce ? 0 : .52, ease: "power2.inOut" });
  }

  return (
    <span className={`splash-photo ${className}`}
      onPointerEnter={e => { if (e.pointerType !== "touch") paint(e, true); }}
      onPointerMove={e => { if (e.pointerType !== "touch") paint(e, false); }}
      onPointerLeave={e => { if (e.pointerType !== "touch" && matchMedia("(any-hover:hover)").matches) clear(); }}
      onPointerUp={e => { if (e.pointerType === "touch") paint(e, true); }}>
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id={`ink-${id}`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues=".02 .02 .01 .05 1 1 1" />
            <feFuncG type="table" tableValues=".04 .17 .47 .77 .55 .84 .98" />
            <feFuncB type="table" tableValues=".1 .37 .68 .82 .34 .56 .89" />
          </feComponentTransfer>
        </filter>
      </svg>
      <img {...photo} />
      <img ref={layer} src={photo.src} loading={photo.loading} decoding="async" alt="" aria-hidden="true"
        className="splash-print img-scan-host" style={{ filter: `url(#ink-${id})` }} />
    </span>
  );
}
