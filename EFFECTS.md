# EFFECTS.md: what moves on index.html, and what was cut (elevate pass, 2026-12-21)

Phone = touch, under 768 px. Rows are the I1 moment IDs from `docs/fgl/I1-MOTION.md` (the 2026-12-12 version of this table listed all 28). The rule of this pass was subtraction: at most one signature and one entrance per section, nothing moving at rest except the mark's idle spin, one idea per scroll beat. Four signature moments are kept and only tightened: opening film (M4), chaos dissolve (M7), crane (M19), mark (M23). Round 2 (R2-B) rebuilt the plane band (M18) as a fifth: same row, same single canvas, so the live count does not change.

Live before: 26 (28 rows, M17 and M28 dead). **Live after: 15** (target 18 or fewer). **R5: 18** (M29, M30, M31 added; at the cap). Recount 12-21 (fix round 1): this line said 16 because M27 was still listed as live after its markup was removed; the proof harness said 27 because it counts every line starting `| M<n> ` that is not marked dead, which took in the cut table below. Cut rows now carry a struck-through ID so only the table of what remains matches; both counters read 15.

## What remains

| Effect | Desktop | Phone | Owner | Evidence |
|---|---|---|---|---|
| M1 hero ignition (was the page veil) | R4: no veil. The poster paints at once (LCP) and lights up over 1.4 s: brightness .22 to 1, blue inner edge flares on, one cold key crosses the steel, then the eyebrow (the veil's own line), headline and body arrive. CSS only, masked by the poster's luminance so the ground stays dark | Same, film at .78 with masked edges | R4-A | css/opening.css "Ignition"; index.html #journey `.ss-film`; the veil rules left in css/choreography.css are now unused (R4-B file) |
| M2 sticky header | Sticky glass bar; no drop-in entrance (cut) | Slides out of the way while the hero pins, back on any upward scroll | B2 | js/motion-core.js "phone: header follows the thumb" |
| M4 hero film scrub | Signature. R4 lock: over the last 28% the film layer pushes in 1.18x, growing away from the copy (ring near 66% of the frame height), the ground falls into a 9px blur, and a per-frame light (rim, blue edge flare, one key sweep) is drawn in the canvas as the pieces seat. R7-A (same effect, not a new one): the film opens 2.2x on the S in a blue haze and dollies back to the whole mark by 34% while one cold rim band crosses the bevel; F98 to F154 is a short dissolve under the key so the ring never leaves frame from 50% on | Signature (no macro, no splice: the phone film is unchanged) | B1, R4-A, R7-A | js/scroll-scrub.js `lockLight`, `drawRig`, `macro`, `paintAt`; css/opening.css `.ss-haze` |
| M5 hero copy chapters | Scroll-linked | Scroll-linked | B1 | js/scroll-scrub.js |
| M7 chaos to system dissolve | Signature | Signature | B1 engine, B2 markup | js/scroll-scrub.js; index.html dissolve section |
| M15 section entrance (`.cx-stagger`) | The one entrance on every content section: children fade up 42 px, scrubbed | Same, scrubbed to the thumb | B2 | js/motion-core.js |
| M16 `.cx-left` / `.cx-right` | Only in the mark block now (B1's markup) | Same | B1 markup, B2 code | js/motion-core.js |
| M18 wordmark flythrough (was the plane band) | Signature, pinned scrub (R3-B: held under the header for 0.9 of a screen, down from 1.2; the scrub starts as the band enters): STRADIGI in the mark's glass and steel, standing on a dark mirror floor, seen from a low camera at its feet; the far letters sink into fog. The jet is among the letters at every scroll stop and never behind them (R4-B): low in front of S T R, under the word at the A (below the feet), climbing in front of D I G I. Lights ride its contrail, so the faces it passes glow and the floor reflects the trail; each letter it crosses comes on. R4-B: the camera orbits (0.8 to 0.14 rad), rises and trucks with the jet; the environment turns with the scroll so a specular band crosses the steel; one additive blue haze sheet behind the word follows the jet; a soft jet shadow on the floor; as "How it works" arrives the word lifts and brightens and a light sweep crosses that heading (same row, same canvas: count unchanged). Framing is solved from every letter and the whole path, so nothing reaches the frame edge | Same, never pinned (scrubbed from the band's top at 85% of the screen to its bottom at 15%), the word stacked STRA over DIGI as one block: R7-B crops the band to the block (height 78vw), centres it, side margins 9%, a shallower orbit (0.44 to 0.1 rad); the jet runs in front of STRA, under DIGI, then climbs in front of both rows. Both widths (R7-B): the reflection fades to zero within 40% of the cap height (0.15 world units over the mirrored feet, so it is gone within 40% of the cap on screen at 1280 even at the steep early angle) and lets go entirely as How it works arrives, with the floor mist. R7-B also re-wired the desktop hand-off: it had read the band's next sibling after the pin wrapped the band, so at 1280 the lift, the heading sweep and the mirror's exit never ran (R4 to R6). Stills re-shot at the new composition (phone 780x612, the cropped band) | R2-B, R3-B | js/motion-bands.js `wordmarkScene`; still `assets/img/wordmark-still*.jpg` for reduced motion, no JS and no WebGL |
| M19 crane band | Signature, pinned scrub. R6-C: rebuilt in the wordmark's steel and blue-700 glass under its studio environment (chamfered blocks, caps glass, sides steel; chrome lattice of rods); one hard top spot with an additive blue haze cone and floor pool; fresnel rim on each block; soft contact shadows that tighten as a block descends; a 0.26 s clock-timed light flash on each landing (same crossing as M30); a perspective camera that climbs the mast with the scrub (same row, same canvas: count unchanged) | Same, never pinned | B2, R6-C | js/motion-bands.js `craneScene`; still `assets/img/crane-still*.jpg` for reduced motion, no JS and no WebGL |
| M20 relay chip | Link with hover | Tap target | B2 | js/motion-bands.js `relayChip` |
| M21 Lenis | Wheel smoothing only (Keeno tuned it, 08-07) | Off: native touch scroll | B2 | js/motion-core.js |
| M23 drag-to-spin mark | Signature | Signature | B1 | js/mark-3d.js |
| M24 mobile menu | None (phone only) | Tap toggles | B2 | js/main.js |
| M25 button hovers / pressed states | Hover | `:active` | B2 | css/base.css |
| M26 testimonial row | Three in view | Native horizontal snap | B2 | index.html trust section |
| M29 steps lit line (R5) | How it works: a steel-to-blue line fills under the three steps with the scroll, a soft light rides its tip, each step's node lights as the light reaches it; reverses on scroll-back | Same, the line runs down the left of the stacked steps; no pin, no sideways travel | R5 | js/motion-core.js "R5 M29"; css/choreography.css |
| M30 crane contact flash (R5) | Each system label flares chrome with a hard offset shadow as its block lands (keyed off the crane's existing .is-placed) | Same | R5 | css/bands.css "R5 (M30)" |
| M31 pricing light sweep (R5) | One slow light crosses the three plans as the row enters, scroll-bound, gone once passed. No plan is singled out: no "highlighted plan" exists in VERIFIED copy, so none was invented | Same, passing down the stacked cards | R5 | js/motion-core.js "R5 M31"; css/choreography.css |

## What was cut, and why

| Effect | Cut how | Why |
|---|---|---|
| ~~M3~~ hero headline scramble | Removed from js/motion-core.js (desktop one-shot and phone scroll-bound version) | Answer key 1.1: the headline is readable at once, no letter scramble. It also garbled the h1 for anyone measuring or reading at the wrong moment. |
| ~~M6~~ hero cursor parallax | js/interactive.js no longer loaded on the home page | A second thing moving under the cursor while the film scrubs: two effect groups in one beat. |
| ~~M8~~ ambient aurora and motes | js/ambience.js no longer loaded on the home page | The only thing moving at rest in the hero and the dissolve (baseline stillness: 843 and 608 changed pixels). Interior pages keep it. |
| ~~M9~~ who-we-help card arrivals | Removed from js/motion-core.js; the grid uses the section entrance (M15) | Four cards arriving from alternating sides with scale and rotation, on a timer on desktop, was a second entrance in one section. |
| ~~M10~~ card photo push-in | Removed from js/motion-core.js | A third motion on the same card while it was still arriving. |
| ~~M11~~ card image drift | `data-drift` removed from the four card images and the drift code removed | A fourth. Nothing else on the site used it. |
| ~~M12~~ card photo hover and press zoom | Rules removed from css/choreography.css | A fifth; decoration with no information. |
| ~~M13~~ card spotlight glow | js/interactive.js no longer loaded on the home page | A glow chasing the cursor (or a line on the phone) across every card. |
| ~~M14~~ word-mask heading reveal | `cx-words` removed from the six home headings; js/choreography.js no longer loaded on the home page | Headings are still and clear; each section keeps one entrance (M15). Interior pages keep it. |
| ~~M22~~ price odometers | js/odometer.js no longer loaded on the home page | A one-second timed roll with no finger input; prices now simply read. Price text is byte-identical. |
| ~~M17~~ `.cx-up` | Dead code removed | No page used it. |
| ~~M28~~ `.reveal` observer | Not on the home page | Still used by interior pages, so the code in js/main.js stays. |
| ~~M27~~ hero progress dots | `.ss-progress` markup removed from the hero (B1, 1d17441) | Removed with the hero tags in B1's pass (super-brain proof/B1-CONTRACT.md s8); no code refers to them now. Listed as live here by mistake until the fix-round recount. |
| Ghost wordmark behind the plane | Span removed from index.html (B2); round 2 brought the word back as geometry, not type (M18) | A 179 px outlined word behind a moving plane was an ornament nobody saw (R1 wow critic: memorability 4/10). The round-2 word is the band's subject, lit and in depth, and adds no font weight to the page. |

## Design-detector findings fixed in this pass (coordinator, 12-21)

- Kicker above heading, four removed (deleted, no words moved, no fact added): "From chaos to system" over the dissolve heading, "Watch it come together" over the crane heading, "Built by an operator" over the operator heading, "Trusted by real local businesses" over the testimonials heading. The three in the hero chapters and "The mark" are B1's blocks.
- Straggler "results." under How it works: `text-wrap: pretty` on section-head paragraphs.
- Veil logo left in the DOM at opacity 0 after the fade: the veil now removes itself 450 ms after it lifts.
- Buried raster still reported: the dissolve's second still (`.ss-layer--b`, chaos-after.jpg) sits at opacity 0 until the visitor scrolls into the dissolve. That is how the M7 signature dissolve works, and its engine is B1's; it is not ignored, it is raised as a SPEC-CONFLICT for the lead.

## Loading (not a motion row, recorded because it changes timing)

- three.js is imported by js/motion-bands.js only after the first scroll, wheel, touch or key on the home page (`data-defer-3d` on `<html>`); interior pages load it at once as before.
- On the home page the plane and crane share one WebGL context that exists only while a band is on screen, and is released with forceContextLoss as the last one leaves.
