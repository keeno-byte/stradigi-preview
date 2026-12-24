# Design

## Design Read (Taste Skill, Phase 2)

**Reading this as:** a trust-first B2B service landing site (multi-page: home,
six system pages, pricing, about/Jason, contact, blog) for non-technical
small-business trade and professional-service owners, with a
**confident-operator-editorial** language (direct, first-person, credibility
before cleverness) — leaning toward native CSS + Tailwind utilities with a
disciplined one-blue/one-accent/two-font system, restrained motion. Not a
component-library app; this is `Persuade` mode per Impeccable's surface
taxonomy, and the audience is exactly the "quiet constraint" case in the
Taste Skill's own brief-inference section: trust-first commerce overrides
aesthetic experimentation.

**Mode:** `Persuade` (Impeccable) — the visitor decides and acts; the six
service pages and pricing are where credibility has to land.

**Redesign classification:** Overhaul. Per `docs/STRADIGI_SOURCE_OF_TRUTH.md`
§9 and Keeno's explicit instruction, the client's current visual system
(seven Google font families, six-plus ad hoc blues, 563KB Thrive-built
homepage) is not a system to preserve — it is evidence of the problem and an
anti-reference. Content and product truth carry over (PRODUCT.md); the
visual world is new.

### Dials

| Dial | Value | Why |
|---|---|---|
| `DESIGN_VARIANCE` | **6** | Enough asymmetry to feel designed, not templated (Awwwards-anchored: Kasia Siwosz's split/offset rhythm, Catalyze AI's angled card stack) — but well short of Awwwards-chaos (9-10), because the buyer is a roofer deciding whether to trust this company with their bookkeeping and lead flow, not a design-forward SaaS buyer. |
| `MOTION_INTENSITY` | ~~4~~ **8, hero only (see override below)** | Original reasoning, kept for the record: fluid CSS transitions and light `whileInView` scroll-reveals only (Section 5.C pattern). No scroll-hijacking, no parallax, no GSAP pin/scrub. This audience is often on a phone in a truck between jobs — motion has to feel premium, never slow the page down or get in the way of finding the phone number. |
| `VISUAL_DENSITY` | **4** | Daily-app range. There is real content to carry (six systems, three pricing tiers, FAQ, testimonials) so this isn't art-gallery-empty, but every reference (both Awwwards picks) uses generous whitespace over packed cards. |

Baseline would have been 8/6/4; VARIANCE stays pulled down from baseline
for the trust-first small-business audience, per the Taste Skill's own
override table (Section 0.A.6 and 1.A). MOTION_INTENSITY's original pull-down
reasoning is preserved above but no longer governs the hero — see the
override note immediately below.

### Motion override (2026-08-07, Keeno, explicit)

The hero section now runs a pinned, scroll-scrubbed 3-scene video journey
("One Mentor → Six Systems → Unlimited Growth") — the exact GSAP pin/scrub
pattern the `MOTION_INTENSITY: 4` row above was written to rule out.
Keeno instructed this directly, after being told the conflict existed, so
this is a deliberate override, not an oversight — recorded here so a
future session doesn't read the row above and "correct" the hero back to
static per stale guidance (this repo's own STALE-CLAIM-001 discipline).

**Widened to page-wide, 2026-08-07 (Keeno, explicit):** "the whole page
needs to have that type of animation movement." The override now covers
cinematic scroll-scrub sections anywhere on the landing page, not just
the hero — first applied to the manifesto ("From chaos to system"
footage). The technical standard for all such sections is the website
motion source material (yt-IR1tzLU-r_4, see
`~/.claude/projects/-Users-keenoarrington/memory/reference_website_motion_source_material.md`):
JPEG frame-sequence scrubbing on canvas, never `video.currentTime`
seeking.

What's **not** overridden: the original audience reasoning (mobile
trade-owner, one hand on a phone) is still real, so `prefers-reduced-motion`
gets a genuine static fallback — no pin, no scrub, just the poster frame
and copy stacked in reading order (`css/scroll-scrub.css`). The override
is "this page may use scroll-hijack motion," not "accessibility no longer
matters here." Rest-of-page `VISUAL_DENSITY`/`DESIGN_VARIANCE` dials are
unchanged.

### Dark-world override (2026-08-07, Keeno, explicit)

The site is now dark-first everywhere: "add the hero's look and feel to
the whole website... every page should have the feel of our above and
below the fold." `css/tokens.css` flips the default `:root` values to
the dark cinematic palette; the original light values survive only
under an unused `[data-theme="light"]` escape hatch, and
`prefers-color-scheme` switching was removed on purpose - one committed
world, not a preference. This supersedes the original light-first
trust reasoning below the same way the motion override supersedes the
motion dial: Keeno heard the trade-off and chose. Do not "correct" the
site back to light per stale guidance. Companion pieces shipped with
the flip: solid CTAs use `--blue-solid` (#1d5fbf) because the
dark-ground accent blue fails 4.5:1 under a white label; the header
wordmark uses the footer's invert treatment; photography runs through
one navy-duotone filter grammar; the card spotlight interaction is
site-wide.

### What each Awwwards reference contributes (not literal, structural)

- **Kasia Siwosz — Coaching for Leaders** (monochrome `#191917`/`#FFFFFF`,
  huge condensed declarative headlines, generous negative space) →
  contributes the **one-mentor voice and confidence**. Stradigi's headlines
  should read like Jason talking directly to one business owner, not a
  feature list. Contributes nothing on color (their palette doesn't fit an
  audience that needs to trust a company with money and leads, not just
  aspire to elegance).
- **Catalyze AI** (navy `#07133b` + green `#1ad079`, clean dashboard-card
  illustration, stat-trio proof, two-tone CTA panels) → contributes the
  **credibility/systems structure**: a disciplined two-color palette, a
  clean way to represent "automation" without a fake dashboard screenshot,
  and stat-led proof blocks.

Neither reference's copy, imagery, or literal palette ships as-is. Every
word of copy still traces only to `docs/STRADIGI_SOURCE_OF_TRUTH.md` or
`references/client-existing/`.

---

## Design system

### Color — one blue, one accent

Deliberately not matching any of the client's six-plus existing blues
(`#0468BF`, `#005CB9`, `#2F8AE7`, `#3569b4`, `#0177b5`, `#29ace0`,
`#03a9f4`, `#42b3ea` — source-of-truth §9); those are the ad hoc accumulation
this rebuild replaces, not source material to average. Blue stays the base
hue because trust-blue is already the category default for this kind of
service and Stradigi already trades on it, but it's now **one** deliberate
blue instead of six accidental ones. Green survives as the single accent
because it already carries real meaning in their brand (their
"reduce cost" / financial-clarity green, `#029009`, used ~99 times per
source-of-truth) and because Catalyze AI proves navy+green reads as
credible-automation, not just "another blue SaaS site."

```css
:root {
  /* Base neutrals - off-black/off-white, never pure */
  --ink:        #0B1220;   /* primary text, light mode */
  --paper:      #FAFAF8;   /* primary background, light mode */
  --paper-dim:  #F1F2F0;   /* section-alternate background, light mode */

  /* Brand blue - one, deliberate, deep (not a Thrive-picker blue) */
  --blue-900:   #0B2A55;
  --blue-700:   #123E7A;
  --blue-500:   #1D5FBF;   /* primary interactive blue */
  --blue-100:   #E4ECFA;

  /* Accent - single green, used sparingly for growth/results signals */
  --green-600:  #147A3D;
  --green-100:  #DFF3E6;

  --radius: 12px;          /* one radius scale, applied everywhere */
}

[data-theme="dark"] {
  --ink:        #F2F3F1;
  --paper:      #0A0E16;
  --paper-dim:  #10151F;
  --blue-500:   #4E8CE8;
  --blue-100:   #16233B;
  --green-600:  #3FBE73;
  --green-100:  #10261A;
}
```

Accent lock: green appears only for growth/results/positive-outcome signals
(stat callouts, "what you get" checkmarks, success states) - never as a
second competing CTA color. Every CTA on the site is the same blue.

### Type — two fonts

- **Display / headlines:** **Sora** (geometric, confident, humanist grotesk
  - not Inter, not a serif; a serif would misread as "law firm" or "luxury
  coach," neither of which is this audience). Self-hosted via `@font-face`
  with `font-display: swap`.
- **Body / UI:** **Archivo** (since 2026-08-09, from the pairing set Keeno
  sent): a high x-height and open apertures, which is what drives legibility
  at small sizes on a phone for a readership that skews older. Source Sans 3
  stays in the stack only as a glyph fallback, never as a chosen face.

```css
--font-display: "Sora", system-ui, -apple-system, sans-serif;
--font-body: "Archivo", "Source Sans 3", system-ui, -apple-system, sans-serif;
```

Home page type scale (elevate pass, 2026-12-21): eight sizes per width, three
weights (400/600/700). Steps: h2, hero h1, h3, lead, body, small (0.95rem),
micro (0.86rem), plus the opening film's label size. Defined at the foot of
the inline style in `index.html`, so the interior pages are unchanged.

No serif anywhere on the site. No Inter. One radius scale (`--radius:
12px`, soft-but-not-pill) applied to cards, inputs, and buttons alike.

### Layout

- Container: `max-width: 1200px`, centered, `padding-inline: 1.25rem` on
  mobile.
- Breakpoints: 480 / 768 / 1024 / 1280 (standard).
- Hero: asymmetric split (text left, real photo or six-systems visual
  right) on desktop per Awwwards-anchored variance; collapses to a single
  centered column under 768px. Headline max two lines, subtext max ~20
  words, one primary CTA visible without scrolling - per the Taste Skill's
  hard hero rules.
- Section rhythm alternates layout families (asymmetric split, full-width
  stat band, card grid for the six systems, testimonial strip, FAQ
  accordion) - no more than two consecutive image+text zig-zag sections.

### Motion

- Entry: `whileInView` fade+rise (`opacity 0→1`, `y: 16px→0`, ~500ms,
  ease `[0.16,1,0.3,1]`), staggered per section, once-only (`viewport:
  {once: true}`).
- Interactive: buttons/cards get a small `-translate-y-[1px]` on `:active`
  and a soft shadow-lift on hover. No infinite loops, no parallax, no
  scroll-hijack.
- Everything above `MOTION_INTENSITY 3` respects `prefers-reduced-motion`
  and collapses to instant/static.

### What this replaces from the client's current site

Seven Google font families (Manrope, Poppins, Literata, Muli, Inter,
Roboto, Libre Franklin, Karla) on one page down to two. Six-plus ad hoc
blues down to one deliberate blue plus one accent. A 563KB Thrive-built
homepage down to a small, self-hosted font set and no page-builder bloat.
Logo stays as-is (transparent PNG wordmark, no vector source available) -
placed, not redrawn.

### Imagery (added 2026-08-06, `VISUAL_GENERATION_SOP.md`)

The client has zero usable photography (source-of-truth §9) and no
photo of Jason exists, so the initial build shipped with abstract SVG
marks only. Added real generated imagery via Pollinations.ai (free
tier, no client budget spent) for the hero background texture and the
four "Who we help" vertical cards - all of it is on-brand
mood/environment imagery (a house roofline, an empty wellness room,
tools on a workbench, an empty office desk), never a claim about a
specific real person or client. This does **not** touch the one
unconditional rule: Jason's own photo stays a labeled placeholder,
never a generated likeness, per `VISUAL_GENERATION_SOP.md` §1 - that
rule doesn't bend for "no budget," it's a copyright/right-of-publicity
question, not a cost question. Two prompts were discarded before
landing on clean versions: one baked a fake logo-like glyph into an
open central negative space, one baked garbled fake text onto a tool
handle - both are the exact failure modes `VISUAL_GENERATION_SOP.md`
§2 documents, fixed the same way (avoid centered convergent
compositions; simplify the composition rather than trust "no text" to
work alone).

**`MOTION_INTENSITY` is unchanged, deliberately.** Adding real imagery
is a graphics enhancement, not a motion one - it does not itself
justify raising the dial past the trust-first reasoning in the Design
Read above. If more motion is wanted later, it needs the same explicit
confirm-before-override step this session insisted on for a different
project's WebGL hero, not a quiet default.

---

## Motion additions — 2026-08-08 (Keeno's "full-site wow factor" directive)

Explicit instruction this session: take the signature moves from our own
freight-motion reference build (`~/freight-motion-site`, the Technique D
worked example) and bring that force to Stradigi, site-wide, not just the
hero. All original code (`js/motion-bands.js`), primitives-built scenes,
Stradigi's own palette and content.

- **Plane band** (`.band3d--plane`): a jet crossing the band on a climbing
  path (enters low, exits high — the growth line), scroll-scrubbed, over a
  ghost STRADIGI outline wordmark. On every page: home, about, pricing,
  contact, systems hub, blog.
- **Crane build** (`.band3d--crane`, homepage): a tower crane assembles six
  glowing blocks into a wall, one per scroll phase, while the six system
  names light up with checkmarks in sync. Pinned scrub from 768px up; page
  flow with no pin below it.
  The metaphor is the positioning: "We don't hand you software. We install
  systems."
- **Chaos-to-system recut**: the manifesto frame sequence rebuilt from the
  continuous 23-60 source segment only (the old 1-21 zoom-in + hard cut at
  21→23 removed — measured, rms spread 326→281 in one step, the visible
  "pulse" Keeno called out). Monotonic zoom-out crop ramp baked in
  (62%→100%, smoothstep): starts tight, one continuous pull-back, the web
  materializes inside that motion.
- **Jason present in person**: real photos from the client's own published
  media library (operator band on home, two on about). Never generated.
- Technique D obligations carried: WebGL feature-detect with graceful
  no-3D fallback, prefers-reduced-motion renders final states, renderer
  disposal on pagehide, device-tier pixel-ratio caps.
- **Crane layout (2026-12-14): the crane is never a backdrop.** It has its
  own grid box: right column beside the words from 768px, between words and
  names below it, with the names in a 2x3 grid that mirrors the wall. As a
  full-bleed layer the mast and jib ran through the headline on desktop and
  through all six name cards on phones.

### Interior-page signatures — 2026-08-08, second pass

Keeno's directive: the interior pages need their own fresh set pieces,
same energy as the plane and crane. Source technique list mined from our
own freight reference's comparison doc (`~/freight-motion-site/docs/
REFERENCE-COMPARISON.md`) - the original reel site (unitedc.io) is dead
(NXDOMAIN), so its extracted frames and our rebuild are the only source.
One signature per page now:

- **Home**: chaos dissolve + crane build + plane band + 3D mark (as before).
- **Systems**: automation conveyor - the six tinted blocks ride a belt
  through a scanning arch that flashes as each passes. Scroll-scrubbed.
- **Pricing**: Stradigi-liveried box truck (blue cab, white box, green
  stripe) crossing on its road line, wheels rolling with your scroll.
- **About**: the journey route - an SVG line drawn by scroll through
  Build, Scale, Exit, Mentor (his own verbs from his own copy). Works
  without WebGL.
- **Contact**: dotted service-area map (the reference globe technique,
  flattened local): rippling point grid, pulsing pins at real relative
  bearings - Pittsburgh NE, Canonsburg HQ (green) center, Washington SW -
  with camera-projected DOM labels.
- **Blog**: the climbing plane band.

All original primitive geometry, same fallbacks as before (no-WebGL,
reduced-motion, disposal, device tiers).

### Deep re-extraction findings — 2026-08-08, 3fps pass

Re-extracted the source reel at 3fps (35 frames vs the original 12) per
the comparison doc's own recommendation. New techniques the 1fps pass
had flattened, and what shipped from each:

1. **The relay**: stacker → gantry → truck → ship, one object carried
   across scenes and section boundaries. Shipped as the pricing truck's
   gantry handoff: the truck pauses under an overhead gantry mid-cross,
   a glowing system-block lowers onto its roof, and it carries the
   payload off. Piecewise scrub travel keeps it reversible.
2. **Odometer-rolling stat digits** (caught "98.2%" mid-roll). Shipped
   as .odo digit strips on the real published prices ($97/$297/$397,
   home + pricing) - animates real figures, never invents them.
3. **Scramble-settle headline text**. Shipped as a one-shot 700ms
   glyph-churn on the hero title at veil lift; real text restored
   verbatim, skipped under reduced motion.
4. **Top-down camera shift mid-page** (side elevation → overhead road →
   ship deck as a layout column). Not shipped - the contact map already
   owns the overhead beat; a second camera-shift sequence would repeat
   it. Logged for a future pass if Keeno wants it.

### The full relay — 2026-08-08, third pass

Keeno's call: run the reel's relay across the whole site, not one page.
One identifiable block (brand-blue body, glowing green band) now travels
the funnel, one leg per page:

1. **Home / crane** - the final block placed on the wall is the relay
   block: built.
2. **Systems / conveyor** - it rides the automation line through the
   scanner: automated.
3. **Pricing / truck** - it's the gantry payload lowered onto the truck:
   delivered.
4. **About / route** - it rides the drawn journey line through Build,
   Scale, Exit, Mentor.
5. **Contact / map** - it descends from the sky and lands at the
   Canonsburg HQ pin, whose ring pulses harder once landed: arrived.
   The next step from there is the booking CTA - the relay ends where
   the funnel does.

Completed legs persist in localStorage; every band carries a relay chip
(five progress dots + the next leg's name) that doubles as navigation to
the next page in the story. Chips are JS-injected enhancement - no-JS
visitors lose nothing structural.

Also this pass, from Keeno's live catch: odometer prices now settle to
their real values at first paint and only roll as the deliberate
scroll-in beat - the zeros-on-load state is gone.

### Ambient layer — 2026-08-09, Keeno's spec via structured questions

Asked, not guessed (his invitation): style = drifting light motes over a
slow-breathing aurora glow; coverage = every dark section site-wide
(hero + chaos pins, interior page heroes, About mission band); intensity
= noticeable but calm. Implementation: one DPR-1 2D canvas per host
(js/ambience.js) - 14-26 motes rising with sine sway and gentle twinkle,
two radial aurora glows breathing on ~14s/19s periods (brand blue + a
whisper of green), additive compositing. Paused when offscreen or tab
hidden; reduced-motion gets a single still frame; no-JS pages keep their
static dark. The plane band also moved above How-it-works on home
(Keeno's call).
