# PATHS-ELEVATE.md: every path of index.html after the elevate pass (elevate-1221 HEAD ff9c40d)

Coverage: this paper covers the round 6 build (ff9c40d, version 20261222e). Round 7 will be re-stamped. Judge R6 (critics/FINAL-JUDGE-R6.md, C17) marked the round 5 version of this table and path-check.txt stale; this is the re-run on round 6 evidence, and no judge has re-read it yet.

Built from the baseline table in PATHS.md (same ids, same checker). Evidence paths are absolute, into the after-r6 harness run (round 6 build): /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6. Result words: PASS = walked and nothing wrong found; PARTIAL = walked in part; FAIL = a defect on the new side; NOT WALKED = no evidence. The checker passes only when every row reads PASS, so it is expected to exit 1; its output is in path-check.txt. Harness section files S00..S12 are shifted one from these ids (the harness has no header section: harness S00 = S1, S01 = S2 ... S11 = contact, S12 = footer).

Engines: headless Chromium (SwiftShader) and headless WebKit. No real iPhone, no Safari, no real GPU. The final judge looked at stills, not recordings.

## Sections (page order)

| id | what | how to reach it | walked-by | Result | Evidence |
|---|---|---|---|---|---|
| S0 | Header + phone menu | load at top; tap hamburger at 320; scroll with menu open | none | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/hero/first-frame-390.png |
| S1 | Opening (hero frame-scrub pin, #journey) | scroll the pin down and back up | harness stills + nopin | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/hero/f75-1280.png |
| S2 | Chaos to system dissolve pin | scroll through the pin, down and back up | harness stills + nopin | PASS | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/sections/S01-1280.png |
| S3 | Who we help (four cards) | scroll past S2 release | harness stills | PASS | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/sections/S02-1280.png |
| S4 | Plane band, now wordmark flythrough | scroll through the band | harness stills (5 positions) | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/band/moment-1280-p045.png |
| S5 | How it works (three steps) | scroll past S4 | harness stills + secpos | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/sections/S04-1280.png |
| S6 | Crane band (six systems pin) | scroll through the pin, down and back up | harness stills + nopin | PASS | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/secpos/crane-50-1280.png |
| S7 | Success System (six cards, #systems) | scroll past S6; tap each card | harness stills | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/sections/S06-1280.png |
| S8 | Operator band (#about) | scroll past S7 | harness stills | PASS | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/sections/S07-1280.png |
| S9 | Trust spotlight + testimonial row | scroll past S8; swipe the row | harness stills | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/sections/S08-1280.png |
| S10 | Pricing (#pricing) | scroll past S9 | harness stills + secpos | PASS | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/sections/S09-1280.png |
| S11 | The mark in your hands (drag to spin) | scroll past S10; drag the mark | harness stills | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/sections/S10-390.png |
| S12 | Contact + footer (#contact) | scroll to bottom; tap Book / Call | harness stills | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/sections/S11-1280.png |

Section notes:

- S0: Only the first frame was captured. The menu tap sequence was not run in this pass (no harness stage covers it).
- S1: Round 6 build. 1280 at 100% the whole mark is in frame, ring complete (final judge R6, pair 015: fixed). First frame is lit at both widths. Still open: 1280 at 75% loses the ring and shows a stray blurred fragment (pair 021, worse than baseline); 1280 at 0% and 25% is the same picture as baseline (013, 017); the 1280 WebKit first frame is empty for about half a second before the poster paints (pair 023). 390 fine. nopin N1 PASS at 320/393/440. Marked PARTIAL, not PASS, for the open 75% frame.
- S2: Stills at both widths; nopin N14 S2 PASS at 320/393/440. Signature kept.
- S3: Visually identical to baseline (judge pairs 061, 062); card motion cut, one entrance remains.
- S4: Five band positions at 390 and 1280 (band/moment.json). Judge R6: the chrome STRADIGI band with the jet (pairs 002, 004) is still the one frame a person remembers. Marked PARTIAL, not PASS, for two named defects on our side: on phone the word breaks into STRA / DIGI, sits low in a tall mostly empty band and the mirror is cut (007, 008, 009); at 1280 the upside-down mirror letters hang above How it works (053).
- S5: Glowing step line (M29) judged a real gain (pairs 027, 053, 054). secpos stills at 0-100 percent. Marked PARTIAL, not PASS, for two minor defects judge R6 named on our side: the step glow reads as a smudge on phone (056); network lines cross the last words of a paragraph (065, section 04 at 1280 in the packet manifest).
- S6: Crane rebuilt in round 6 (R6-C) in chrome and blue glass with a spotlight; judge R6 calls it fixed on both widths (pairs 027, 029, 030, 033, 034, 035), small on phone. Stills at 0/25/50/75/100 percent and nopin N14 S6 PASS at 320/393/440 (round 6 harness).
- S7: Stills at both widths. Tapping each card not walked. At 1280 the Growth Mentorship card has a large empty gap and a dim Start here (judge R6 pair 081; baseline shows the same gap in pair 069, so not a regression).
- S8: Stills at both widths.
- S9: Stills at both widths. Row swipe not measured (gesture.json notMeasured). Testimonial text byte-identical to baseline (FACT-DIFF.md).
- S10: Text identical to baseline (pricing.html 0 diff lines, 7 dollar signs both sides). Odometers cut; baseline roll glitches gone. Light sweep M31 added.
- S11: Whole coin with ring on phone (judge pair 078). Drag vs vertical scroll NOT measured.
- S12: Stills at both widths. Tapping Book / Call not walked; links all 200 (links.txt).

## Seams (every section boundary)

| id | what | how to reach it | walked-by | Result | Evidence |
|---|---|---|---|---|---|
| S0-S1 | Seam between S0 and S1: no hard colour jump, no doubled layer, no blank band | scroll across the boundary slow and flick at 320, 440, 1440 | full-page stills only | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/full-390.png |
| S1-S2 | Seam between S1 and S2: no hard colour jump, no doubled layer, no blank band | scroll across the boundary slow and flick at 320, 440, 1440 | full-page stills only | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/full-390.png |
| S2-S3 | Seam between S2 and S3: no hard colour jump, no doubled layer, no blank band | scroll across the boundary slow and flick at 320, 440, 1440 | full-page stills only | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/full-390.png |
| S3-S4 | Seam between S3 and S4: no hard colour jump, no doubled layer, no blank band | scroll across the boundary slow and flick at 320, 440, 1440 | full-page stills only | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/full-390.png |
| S4-S5 | Seam between S4 and S5: no hard colour jump, no doubled layer, no blank band | scroll across the boundary slow and flick at 320, 440, 1440 | full-page stills only | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/full-390.png |
| S5-S6 | Seam between S5 and S6: no hard colour jump, no doubled layer, no blank band | scroll across the boundary slow and flick at 320, 440, 1440 | full-page stills only | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/full-390.png |
| S6-S7 | Seam between S6 and S7: no hard colour jump, no doubled layer, no blank band | scroll across the boundary slow and flick at 320, 440, 1440 | full-page stills only | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/full-390.png |
| S7-S8 | Seam between S7 and S8: no hard colour jump, no doubled layer, no blank band | scroll across the boundary slow and flick at 320, 440, 1440 | full-page stills only | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/full-390.png |
| S8-S9 | Seam between S8 and S9: no hard colour jump, no doubled layer, no blank band | scroll across the boundary slow and flick at 320, 440, 1440 | full-page stills only | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/full-390.png |
| S9-S10 | Seam between S9 and S10: no hard colour jump, no doubled layer, no blank band | scroll across the boundary slow and flick at 320, 440, 1440 | full-page stills only | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/full-390.png |
| S10-S11 | Seam between S10 and S11: no hard colour jump, no doubled layer, no blank band | scroll across the boundary slow and flick at 320, 440, 1440 | full-page stills only | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/full-390.png |
| S11-S12 | Seam between S11 and S12: no hard colour jump, no doubled layer, no blank band | scroll across the boundary slow and flick at 320, 440, 1440 | full-page stills only | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/full-390.png |

Seam notes: the slow and flick crossing at 320, 440 and 1440 was not run for any seam. Full-page stills exist at 390 and 1280 but show long dark stretches where scroll reveals had not fired (judge: likely a capture artifact, not proven). S1-S2 PARTIAL: the phone hero was made to end on the chaos section's top colour (commit 3baa264) and the grey hero seam strip was fixed (R3-A/R4-A); desktop crossing not walked. S4-S5 PARTIAL: the wordmark hand-off into How it works was built in R4-B (commits 4ce9ac5, e7b4ad1) and the round 6 nopin walk passes N1 at three phone widths; not walked at 1440.

## Features

| id | what | how to reach it | walked-by | Result | Evidence |
|---|---|---|---|---|---|
| F-a | Hero pin and scrub | S1 vertical up/down/reversal, diagonals, flick, start on canvas/copy/edge | nopin N1 | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/gesture.json |
| F-b | Dissolve pin | S2 same gesture set | nopin N14 S2 | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/gesture.json |
| F-c | Wordmark band (was plane) | S4 vertical up/down, flick, start on canvas | nopin N1 + band stills | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/band/moment.json |
| F-d | Crane pin | S6 gesture set, six names, tap relay chip | nopin N14 S6 | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/gesture.json |
| F-e | Scrubbed entrances (one per section) | S3, S5, S7-S12 slow/medium/flick and reversal | nopin N1 | PARTIAL | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/gesture.json |
| F-f | Odometers | S10 prices read right | FACT-DIFF | PASS | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/FACT-DIFF.md |
| F-g | The drag mark | S11 horizontal drag spins; vertical drag scrolls | none | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/gesture.json |
| F-h | Menu | S0 tap toggle, tap link, small scroll, big scroll | none | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/gesture.json |
| F-i | Testimonial row (horizontal) | S9 swipe, vertical swipe on a card, diagonal | none | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/gesture.json |
| F-j | Form with keyboard open | S12 and contact.html: focus field, keyboard up, scroll | none | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/gesture.json |
| F-k | Page top and bottom rubber band | overscroll at top and bottom | none | NOT WALKED | /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/proof/after-r6/gesture.json |

Feature notes:

- F-a: Vertical walk PASS at 320/393/440 phone. Diagonals, long press, WebKit touch not measured. 1280 end frames lose to baseline.
- F-b: N14 S2 PASS at 320/393/440; other gestures not measured.
- F-c: Stills at 5 positions both widths, N1 PASS; flick and canvas-start not measured.
- F-d: N14 S6 PASS; relay chip tap not walked.
- F-e: Whole-page walk PASS; reversal and flick at desktop not measured.
- F-f: Cut from the home page (M22): prices render plain; text byte-identical to baseline.
- F-g: gesture.json notMeasured lists mark drag vs vertical scroll.
- F-h: No harness stage covers the F20 menu sequence in this pass.
- F-i: gesture.json notMeasured lists testimonial swipe.
- F-j: Not run. contact.html is unchanged from baseline (git diff empty).
- F-k: Not run.
