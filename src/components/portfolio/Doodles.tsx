/**
 * Faint hand-drawn ink doodles behind a chapter (painted with p5.brush and
 * baked to transparent images in public/img/doodles). Pure decoration: they
 * sit under the content, ignore the pointer and drift a little with scroll
 * (`.doodle` parallax in useSectionAnimations).
 *
 * The parent must be `position: relative; isolation: isolate` (.paper and
 * .ink-chapter are), so z-index -1 lands above its ground and below content.
 */
type Doodle = {
  name: "sprig" | "plane" | "sparkles" | "moon" | "bulb" | "cup" | "compass";
  top: string;
  left?: string;
  right?: string;
  size: number;   // px at desktop width; scales down with the viewport
  rotate?: number;
};

export default function Doodles({ items, tone }: { items: Doodle[]; tone: "ink" | "paper" }) {
  return (
    <div aria-hidden="true" className={`doodles doodles--${tone}`}>
      {items.map((d) => (
        <img
          key={d.name + d.top}
          src={`/img/doodles/doodle-${d.name}.webp`}
          alt=""
          width={400}
          height={400}
          loading="lazy"
          decoding="async"
          className="doodle"
          style={{
            top: d.top,
            left: d.left,
            right: d.right,
            width: `clamp(${Math.round(d.size * 0.55)}px, ${((d.size / 1440) * 100).toFixed(2)}vw, ${d.size}px)`,
            rotate: d.rotate ? `${d.rotate}deg` : undefined,
          }}
        />
      ))}
    </div>
  );
}
