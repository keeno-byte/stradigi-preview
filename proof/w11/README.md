# w11 (Round 4): the page scrubs pre-rendered station frames; copy off the object

Branch `wild-w11` off `wild-int3` 0a1d4e7, with `wild-w10` merged as each station landed (all six on real
frames by 76637d3; station 1, 2, 3, 4, 6 v2 re-renders merged after).

## What changed (files w11 owns only)

- `index.html`: each of the six stations is a `.station-stage` (lit still for the static tier, a canvas for the
  scrub, the copy). Station 6's numeral is now "Start here" (no 06), so the intro's "Growth Mentorship is where
  every partnership begins" and the numbering agree (C3-FUNC 13). New `css/station.css`, `js/station-scrub.js`.
  Laptop hero: the still is scaled 1.16x about its right edge so the shop is ~60 % of the frame, copy on the
  wall's dark.
- `css/station.css` (new): section 220 vh (180 vh on tall screens), native `position: sticky` stage under the
  header, opaque ground (the world canvas never shows through), copy only in w10's clear zone (wide: left 40 %;
  tall: lower 38 %; tablets: frame on top, copy under), 14 px outlined numeral, no scrim over the object. Still
  tier (no JS / reduced motion): one screen per station, the LIT frame 15, every list open; on phones the still
  stacks picture-then-words. The STILLS block is generated from w10's manifest by `stills.py`.
- `js/station-scrub.js` (new): frame i from scroll progress, cross-fade of the two neighbours on canvas;
  nothing fetched before the first scroll/wheel/touch/key; a station loads within 1.5 screens; LRU of 2
  stations; DPR cap 1.5; one passive scroll listener that only schedules a rAF; IntersectionObserver for
  loading; copy fades while a stage arrives/leaves so two stations' words are never both readable; focused
  copy is never faded. Frame set by aspect ratio (same queries as the CSS). A station missing from the
  manifest, or whose frames fail, keeps its lit still on the same sticky stage (no height change mid-scroll).
- `css/hero-night.css`: the old station scrim and giant numeral are gone; the closing block paints the lit shop
  itself (same still as the opening, already cached: 0 new bytes) with the headline in the still's own dark
  (laptop: left; phone and portrait: a dark band under a sign-to-sill crop with the dark storey above it). It
  no longer depends on the world canvas under world.css's street dim.
- `css/rail.css`: old station ground/frame/card rules removed (moved to station.css).

## Runs

- `r1/` (placeholder frames for all six): page checks and station checks, see `r1/checks.json`,
  `r1/stations.json`.
- `r2/` (stations 1, 2, 4 real): contrast min 11.49:1 over 120 text blocks, 0 copy blocks outside the clear zone.
- `r3/` (all six real, HEAD 0d791f2): overflow 0 at 360/390/768/1280/1920; 0 targets under 44 px; keyboard 45/45
  (390) and 51/51 (1280) reached in DOM order, 0 without a ring; Home -> scrollY 0; wheel 0 stuck; no-JS and
  reduced motion 52 links, 0 errors; contrast min 11.49:1 over 240 text blocks (6 stations x 5 progress points x
  4 blocks x 2 widths), 0 under 4.5; 0 copy blocks outside the clear zone; sticky stage pinned at 0-100 % and
  gone at 112 % for all 6 at both widths; Space 25 presses 0 stuck, End reaches max, Home 0; touch 20 swipes 0
  stuck; 390 at CPU x4: draw p95 0.7 ms (max 1.0), rAF p95 18.5 ms, 0 long tasks; at most 2 stations' frames
  held (LRU); 0 frame/three/GLB requests before first scroll at both widths.

## Not verified

- A real iPhone (hold, as every round). Paint timing (check 7) not re-run in r3 (queue time); r1 had none of
  the hero bytes changed except a CSS transform.
- Facts: 177 sentences; the two flagged lines ("Six systems, not a feature list." and the trademark list) were
  already on wild-int3 and are not w11's.
- Seen in the r3 sheets: all six S lamps sit inside the frame and clear of the nav at both widths (station 6 v2
  moved its S off the right edge). At 1280 the dot rail overlaps the right end of station 2's sign frame.

Harness: `run.sh <tag>` (w9's `check.mjs` for layout, keyboard, tiers, facts, paint; `check.mjs` here for the
stations), always under `heavy-lock.sh`. Sheets: `sheets.py` (rows = stations, columns = 0/25/50/75/100 %).
