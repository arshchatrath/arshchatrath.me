# Motion on arshchatrath.me

A design audit of the portfolio's animations and transitions: what already
runs, what was added in this pass, and which popular effects were left out
on purpose. Every effect respects `prefers-reduced-motion`: under it, content
shows at rest and nothing stays hidden.

## What the site already does

| Area | Effect |
|---|---|
| Opening | Laser preloader engraves the name in ink on paper; the paper lifts off like a liquid curtain (drips trailing) onto the black hero, where the name cracks into strips and snaps back (strip-slice). |
| Hero | Variable-font letters widen near the cursor and breathe once; the intro paragraph decodes from noise; stats rise out of their rule. |
| Nav | On first load it unrolls like a scroll: shut in the centre, two lit rollers travel to the edges, the links appear as the rollers pass, then one flash. Web Animations on transform/opacity, so it runs on the compositor; after the laser opening it waits until the lifting paper has cleared the top. |
| Background | Faint hand-drawn ink doodles (sprig, paper plane, sparkles, moon, bulb, cup, compass), painted with p5.brush, drifting slightly with scroll; ink on paper, paper-white on black. |
| Hero, left | Vertical "Scroll · the story" cue with an ink drop running down a line. |
| Everywhere | Custom cursor with verb labels (DRAG, OPEN, JUMP, READ, TALK), magnetic buttons, Lenis smooth scroll. (The scroll-velocity skew is off on the paper chapters: shearing them against the liquid seams read as a glitch.) |
| Scroll position | Santioni's scrollbar: a short fixed-size slim pill on the right edge that inverts against what's behind it (ink on paper, paper on ink) and stretches like a drop with scroll speed. Plus a chapter counter in the nav. |
| Headings | Line-by-line masked reveal (SplitText). |
| Chapter breaks | Liquid WebGL seams between black and paper chapters (see 8). |
| About | City sketches in inked panels with inset parallax. |
| Story | ASCII wall spreads out from one illustration, decodes "then it clicked", and pulls back into the next. |
| Work | Sticky card stack; cards tilt in from 3D; captions land one by one, Result last with a glow; GitHub and live-site pills on each project that has them. |
| X-Factor | A hand-inked watercolour Venn (painted with p5.brush, baked to three transparent images): each circle blooms open from its centre like a wash spreading, the three drift together as you scroll in, labels settle after; the photo drifts slightly against the scroll; trait cards rise in turn; pointer parallax; hover isolates a circle. |
| FAQ | Cards deal in; a spotlight follows the cursor. |
| Hire Me | The name returns in strips, then HIRE ME flips up; the lanyard badge drops in and can be dragged. |
| Routes | Curtain wipe between pages. |

## Added in this pass

These are the effects that set the tone on award-winning portfolios right
now, picked where the site had a gap and where they fit what's already there.

### 1. Scroll-scrubbed word reveal (About paragraph)
The About paragraph starts dim and each word lights up as you scroll past it,
so the reader's eye is paced through the story. Replaces the line reveal on
that one paragraph only.
*Where:* `.scrub-words` in `AboutSection.tsx`, timeline in `useSectionAnimations.ts`.

### 2. Text scramble and underline draw (nav links)
On hover, a nav label scrambles through random characters and resolves left
to right while an underline draws in. It matches the decoding intro, so the
nav speaks the same language as the hero.
*Where:* `useScrambleHover` in `PortfolioNavigation.tsx`, `.nav-link` in `portfolio.css`.

### 3. Count-up stats (hero)
8,000+, 12,000+ and Top 1% count up from zero as they rise into place,
instead of appearing as fixed text.
*Where:* `.stat-count` in `HeroSection.tsx`, tween in `useHeroAnimation.ts`.

### 4. Clip-path image reveal (About and X-Factor photos)
Photos unveil from the bottom edge while scaling down from 1.15, a curtain
reveal rather than a fade.
*Where:* `.clip-reveal` images, timeline in `useSectionAnimations.ts`.

### 5. Rolling button labels
On hover, a button's label rolls up and an identical copy rolls in from
below. Applied to Hire me, Let's Talk and the Figma pill.
*Where:* `.roll` / `.roll-in` spans, styles in `portfolio.css`.

### 6. Cursor spotlight on work cards
A teal glow follows the cursor across a project card and lights its border
where the cursor is nearest, and the whole card picks up a teal halo on
hover. On touch screens a resting glow sits along each card's top.
*Where:* `.work-card` pointer tracking in `useSectionAnimations.ts`, `.work-card::before/::after` in `portfolio.css`.

### 7. Banner zoom on hover (work cards)
A project's banner art eases to 1.04 inside its frame when you hover the card.
*Where:* the banner `<img>` in `WorkSection.tsx`.

### 8. Black and paper chapters with liquid seams
Taken from the reference site's rhythm: the page now alternates black and
paper-white chapters like the panels of a comic, instead of staying black
with cyan throughout.

| Chapter | Ground |
|---|---|
| Hero | black |
| About | paper |
| Story, Work | black |
| X-Factor, FAQ | paper |
| Hire Me | black |

- **The seams are liquid.** A small fragment shader draws them: a signed-distance liquid surface that keeps flowing, joined by smooth-min to drips that stretch with scroll speed and drops that grow, pinch off and fall, with a tight halftone fringe and a faint teal glow on the dark side. They render like video frames: one shared WebGL renderer, driven by the same GSAP ticker as Lenis, each frame a pure function of the seam's scroll position, the clock and scroll speed, copied into a plain 2D canvas per seam. No per-seam loops and no stale WebGL buffers, so no flicker. Without WebGL a seam is a plain paper split.
- **Comic details on paper.** A faint halftone texture heavier toward the corners; city sketches, trait cards and the open FAQ card get ink borders with hard offset shadows; the polaroid casts a solid shadow; the Venn circles are inked.
- **Colour roles.** Paper `#f1ece2`, ink `#141414`. Cyan stays the accent for fills; text in cyan darkens to `#006a80` on paper so it passes contrast.
- **The nav follows.** Over a paper chapter it turns to paper with ink text. It switches at the middle of each seam (the seams are half paper) and with no colour fade, since fading between black and paper passes through grey.

*Where:* `InkBreak.tsx` (`to="paper" | "ink"`), the `.paper` wrappers in `Portfolio.tsx`, the "Paper chapters" block in `portfolio.css`, the nav toggle in `useSectionAnimations.ts`.

### Fixed along the way
The Venn circles' outlines never drew: the timeline animated an attribute
named `strokeDashoffset`, which SVG ignores. It now animates the CSS property.

## Considered and left out

| Effect | Why not |
|---|---|
| Horizontal-scroll project gallery | Would replace the sticky card stack, which already works and reads well; a layout change, not a tweak. |
| Footer curtain reveal (page lifts off a fixed footer) | Hire Me is the climax with its own sequence; pinning it under the page would hide the lanyard drop and the name bookend. |
| WebGL image distortion on hover | The ambient field already runs one WebGL context; a second one per image costs battery for little gain. |
| View Transitions API for routes | The existing curtain wipe already covers route changes and keeps the WebGL canvas alive across them. |
| Preloader percentage counter | The laser engraving already is the loader; a number would compete with it. |
| Infinite logo marquee | There are no client logos to show, and a ticker already runs in Work. |

## Rules every effect follows

- Under reduced motion, nothing animates and nothing is left hidden.
- Pointer-only effects (scramble, spotlight, rolling labels) are decoration.
  The links and buttons work the same without them, and touch screens skip them.
- Scroll-linked effects use transforms, opacity and clip-path only, so they
  stay on the compositor.
- No blend modes or backdrop blur on anything that is always on screen (the
  nav, the scrollbar, floating pills). Measured: they forced the page behind
  them to re-render every scroll frame and were the main cause of scroll
  jank. Colour changes over paper are done with a class instead.
- No WebGL context is created during the opening. Creating one can freeze
  the page for up to a second on Windows; the background field and the seams
  build after the entrance, in idle time, and the seams compile their shader
  off the main thread.
- Low-memory machines (`deviceTier() === 1`: 4 GB RAM or less, 4 cores or
  fewer) skip the background field, so only one WebGL context runs, and the
  seams draw at 0.6x resolution and about 30fps.
