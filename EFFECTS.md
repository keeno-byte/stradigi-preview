# EFFECTS.md: effect parity (gesture SOP section 9), index.html, 2026-12-12

Phone = touch, under 768 px. A phone cell of EMPTY, "plays once", or a timed one-shot of about a second or less with no finger input is FAIL (SOP section 9.3) unless Keeno approved that row in writing. "Finger action owed" is what the build must give a thumb; it is the to-do, not a claim that it exists. IDs match `docs/fgl/I1-MOTION.md`. Today's state, before any change.

| Effect | Desktop behavior | Phone behavior today | Finger action owed | Evidence |
|---|---|---|---|---|
| M1 page veil load-in | Timed curtain, 1.35 s minimum | Same timed curtain, no finger input | Tap or swipe dismisses it; otherwise accept as a load state (needs Keeno row) | js/motion-core.js:171-218; css/choreography.css:276-322 |
| M2 header entrance + sticky blur | Drops in once, sticky glass bar | Same; no scroll-linked settle after the hero | Header state follows scroll (settles after hero; no overlap with hero copy) | js/motion-core.js:183; css/base.css:183-189 |
| M3 hero headline scramble | One-shot 700 ms | Same one-shot, no finger input | Fold into hero scrub, or Keeno-approved row | js/motion-core.js:192-215 |
| M4 hero frame-scrub film | 180 frames, 1900 px pin | 90 frames, same 1900 px, page moves 1.5x finger (Lenis) | Scrub at exactly the finger's pace; pin length sane on phone | js/scroll-scrub.js:253-270; index.html:344-348; js/motion-core.js:55-56 |
| M5 hero copy chapters | Three beats by scroll | Scroll-linked, follows the finger (at 1.5x) | Keep, verify handoff at 320 | js/scroll-scrub.js:207-225 |
| M6 hero cursor parallax | Canvas/copy drift with cursor | EMPTY | Gyro-free finger equivalent: drift with drag/scroll velocity, or Keeno-approved omission | js/interactive.js:18-20,57-66 |
| M7 chaos to system dissolve | Scrubbed opacity blend, 620 px | Scroll-linked on mobile stills; at 1.5x finger | Dissolve tracks the finger one to one | js/scroll-scrub.js:51-82; index.html:385-393 |
| M8 ambient aurora + motes | Idle drift, 26 motes | Idle drift, 14 motes, own clock | Decorative; optional finger-driven drift; no row owed unless Keeno asks | js/ambience.js:13,35,125-135 |
| M9 vertical-card entrance | 0.9 s timed play from alternate sides | Same timed 0.9 s play started by scroll | Scrub to the finger, or a finger-led row/stack | js/motion-core.js:135-146 |
| M10 card photo push-in | Scrubbed 1.14 to 1 | Scrubbed (follows scroll) | Keep, verify | js/motion-core.js:147-153 |
| M11 card image drift | Scrubbed x/y drift | Scrubbed (follows scroll) | Keep, verify | js/motion-core.js:118-133 |
| M12 card photo hover zoom | Hover zoom 1.06 | EMPTY | Touch equivalent: press-state or scroll-linked zoom | css/choreography.css:264-268 |
| M13 card spotlight | Cursor radial glow | EMPTY | Glow follows touch point on press, or on scroll-through | js/interactive.js:69-86; css/interactive.css:20-45 |
| M14 `.cx-words` heading reveal | Scrubbed word reveal | Scrubbed (follows scroll) | Keep, verify no half-drawn state | js/motion-core.js:105-116 |
| M15 `.cx-stagger` groups | Scrubbed stagger | Scrubbed (follows scroll) | Keep, verify | js/motion-core.js:93-104 |
| M16 `.cx-left`/`.cx-right` | Scrubbed side entrance | Scrubbed (follows scroll) | Keep, verify at 320 (70 px offset vs width) | js/motion-core.js:73-82 |
| M17 `.cx-up` | Unused on this page | n/a | None owed (dead rule) | js/motion-core.js:83-92 |
| M18 plane band | Full-size scrubbed crossing | Scrubbed but half-size, no antialias (`lowTier` under 900 px) | Full-quality scroll-linked crossing on phone | js/motion-bands.js:26,263,294-296 |
| M19 crane band pin | Pinned scrub, six names light | Same engine, 1.25-1.5 screens of pin, framing shifted under 640 | Verify pin length and names at 320; finger-paced | js/motion-bands.js:411,541-550 |
| M20 relay chip | Link with hover state | Tappable link; hover EMPTY | Tap target at least 44 px; pressed state | js/motion-bands.js:102-115; css/bands.css:286-306 |
| M21 Lenis smooth scroll | lerp 0.1 wheel | `syncTouch: true`, `touchMultiplier: 1.5`: page 1.5x finger, second scroll owner | Native touch scroll, one owner, ratio within 10 percent of 1.0 | js/motion-core.js:55-56 |
| M22 odometers | One roll on enter | One roll on enter, own timer (about a second), no finger input | Roll bound to scroll position, or Keeno-approved one-shot | js/odometer.js:80-95 |
| M23 drag-to-spin mark | Drag spin, inertia, hover tilt | Horizontal drag spins; vertical passes to page; hover tilt EMPTY | Keep drag; verify never steals a vertical scroll; idle spin continues | js/mark-3d.js:128-165; css/interactive.css:124 |
| M24 mobile menu | Hidden | Tap toggles `is-open` | Opens/closes at 320; scroll lock behavior walked | js/main.js:2-9; css/base.css:259-270 |
| M25 button/link hovers | Hover colour/shadow | EMPTY (no pressed state audited) | `:active` pressed state on every tap target | css/base.css:168,178,227,290 |
| M26 testimonial horizontal row | Three cards in view | Native horizontal snap row, 82 percent cards | Horizontal swipe wins in-row, vertical wins on page; walk F-i | index.html:178-197 |
| M27 hero progress dots | Active dot follows beat | Same | Keep | js/scroll-scrub.js:224; index.html:374-376 |
| M28 `.reveal` observer | Unused on this page | n/a | None owed (dead rule) | js/main.js:11-30 |

Rows: 28 (every I1 moment). Phone cells that are FAIL today by the section 9.3 rule: M1, M3, M6, M9, M12, M13, M22, M25 (EMPTY or timed one-shot), plus M4, M5, M7, M18, M21 pending the measured finger-to-page ratio.
