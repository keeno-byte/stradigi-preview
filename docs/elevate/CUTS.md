# CUTS.md: the 28 motion rows, each marked keep / tighten / cut (elevate pass, branch elevate-1221, HEAD ff9c40d, round 6 build)

Coverage: this paper covers the round 6 build (ff9c40d, version 20261222e). Round 7 will be re-stamped.

Source: the baseline table (28 rows, M1-M28, ids from docs/fgl/I1-MOTION.md) and /EFFECTS.md as it stands after round 6 (the live count is unchanged from round 5: R6-C rebuilt the crane inside its existing row). Baseline live rows 26 (M17 and M28 dead). After: 18 live rows (M1, M2, M4, M5, M7, M15, M16, M18-M21, M23-M26, plus the three round-5 additions M29-M31), 0 dead, at the cap of 18. The rule was subtraction: at most one signature and one entrance effect per section, nothing moving at rest but the mark's idle spin. The four signature moments (opening film M4, chaos dissolve M7, crane M19, mark M23) were never removed.

| Row | Effect | Call | One-line reason |
|---|---|---|---|
| M1 | Page veil / hero opening | tighten | Veil removed; the poster paints at once and lights up over 1.4 s (round 4); the first frame is lit at both widths (round 6, R6-A; judge R6). Open: about half a second of empty first paint before the poster on a slow phone (pair 023). |
| M2 | Sticky header | tighten | Drop-in entrance cut; phone header steps out of the way while the hero pins. |
| M3 | Hero headline scramble | cut | Headline must be readable at once (answer key 1.1); it also garbled the h1. |
| M4 | Hero film scrub | keep | Signature. Tightened: lock push-in and per-frame light (rounds 2-4); round 6 (R6-A) solved the lock push-in per viewport and kept the ignition from replaying when the pin reparents. |
| M5 | Hero copy chapters | keep | Scroll-linked copy is the story of the film; unchanged in role. |
| M6 | Hero cursor parallax | cut | A second thing moving under the cursor while the film scrubs. |
| M7 | Chaos to system dissolve | keep | Signature; kept as is. |
| M8 | Ambient aurora and motes | cut | The only thing moving at rest on the home page (843 and 608 changed pixels at baseline). Interior pages keep it. |
| M9 | Who-we-help card arrivals | cut | A second entrance in one section; the grid uses M15. |
| M10 | Card photo push-in | cut | A third motion on a card that was still arriving. |
| M11 | Card image drift | cut | Nothing else used it; a fourth motion on the same card. |
| M12 | Card photo hover and press zoom | cut | Decoration with no information. |
| M13 | Card spotlight glow | cut | A glow chasing the cursor across every card. |
| M14 | Word-mask heading reveal | cut | Headings should be still and clear; one entrance per section. Interior pages keep it. |
| M15 | Section entrance (.cx-stagger) | keep | The one entrance on every content section. |
| M16 | .cx-left / .cx-right | tighten | Now only in the mark block. |
| M17 | .cx-up | cut | Dead code, no page used it. |
| M18 | Plane band | tighten | Rebuilt as the wordmark flythrough (the one new signature beat); the plane stays as the jet. Ghost outline wordmark removed (an ornament nobody saw). |
| M19 | Crane band | keep | Signature, kept and rebuilt in round 6 (R6-C): chrome lattice and blue glass blocks under a top spot, rim glow, contact shadows, landing flash (M30), plus stills for reduced motion, no JS and no WebGL. Judge R6 calls it fixed on both widths (pairs 027, 029, 030, 033, 034, 035) and small on phone. It was the weakest beat in round 5. |
| M20 | Relay chip | keep | A link, not an effect. |
| M21 | Lenis wheel smoothing | keep | Keeno tuned it (08-07); off on touch. |
| M22 | Price odometers | cut | A one-second roll with no finger input; prices now just read. Price text byte-identical. |
| M23 | Drag-to-spin mark | keep | Signature; one idle spin allowed. |
| M24 | Mobile menu | keep | Phone navigation. |
| M25 | Button hover / pressed states | keep | Feedback, not decoration. |
| M26 | Testimonial row | keep | Native horizontal snap on phone; unchanged. |
| M27 | Hero progress dots | cut | Markup removed with the hero tags in round 1; it was listed live by mistake until the recount. |
| M28 | .reveal observer | cut | Not on the home page; the code stays only for interior pages. |

Added in round 5 (not part of the 28; each replaces ornament with one scroll-bound moment): M29 steps lit line (How it works), M30 crane contact flash, M31 pricing light sweep (no plan singled out, since the verified copy names no highlighted plan).

Tally of the 28: keep 11 (M4, M5, M7, M15, M19, M20, M21, M23, M24, M25, M26), tighten 4 (M1, M2, M16, M18), cut 13 (M3, M6, M8, M9, M10, M11, M12, M13, M14, M17, M22, M27, M28). Live after, including M29-M31: 18.

Interior pages (R6): no change named here; git diff of all 11 interior pages against elevate-baseline is empty, and they keep M8, M14, M28.
