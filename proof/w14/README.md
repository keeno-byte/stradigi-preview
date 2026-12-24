# w14 (Round 6, last): no half-states. Travels at 3x frames, floor lifted.

Answer to FINAL-JUDGE-R5, "ONE gap for round 6": the page will draw ONE frame (W15, js), so every travel needed
three times the frames on the same camera path, and no frame may sit under clear-zone luma 28.

## What changed (tools/blender, this worktree only)

- `shop_flight_plan.py` -> `shop-flight-plan.json`: the new numbering. Every frame n carries f, its position on
  W12's own timeline. Stops keep W12's integer f; travel frames are evenly spaced in f strictly between the stops
  (12 W12 frames -> 33), so the camera path, its easing (zero tangents at the stop keys) and the total route are
  W12's own spline, just sampled 3x as densely. The pull-back: 24 -> 72, ending exactly on the street pose.
  Layout per width: hero twin 0, push 1-33, stops of 25 frames, five travels of 33, pull-back 349-420 = 421 frames.
- `shop_flight.py --plan`: renders a plan range by n (PNG named by n), at fractional f; `apply_lift` scales the
  fill rig per frame (lin: the warm ceiling bounce = the floor's fill; lgl: the cool card in the glass, held to a
  fraction of lin because it greys the walls; lext: both street lamps, sign spill, sky). All 1.0 = W12 exactly.
  New: `streetlamp_left`, a second lamp up the block, linked to the exterior only (0 W at lext 1).
- `shop_flight_lift.json`: the lift per stop and the mid-travel hump per travel, per width, set from two
  calibration rounds (luma after the encoder's toe LUT) and the first rendered chunks.
- `shop_flight_encode3.py`: encodes, measures every final WebP, writes the manifest (W12 keys in the new numbering
  + `segments`), `luma.json` and `contact-{w}.jpg` (label = n, source r rendered / k kept / p provisional, luma;
  red = under 28). A not-yet-rendered n is W12's nearest frame, marked provisional, so the page never 404s.
- `shop_flight_stale.py`: after a lift change, lists/deletes PNGs rendered with an older lift so no travel mixes two
  curves. `shop_flight_chain3.sh`: chunks under heavy-lock, encode + commit after each.

## Manifest for the page (W15)

`frames` 421; `dwell` {name: [a, b]}; `travel` [[a, b], ...] (first one includes frame 0, last one is the pull-back);
`hero_crossfade_frame` 0; `segments` [{kind, from, to, station}] covering 0..420 in order. Travel `station` is the
stop the camera is heading to; the pull-back is `{"kind": "travel", "station": 6, "exit": true}`.
Stops are 25 frames (W12's [12, 36] inclusive), travels 33, so scroll units per frame differ by segment.

## Kept W12 stops (not re-rendered)

Kept where every frame already clears 28: phone stops 1-2 (smart-automation, authority-builder); laptop stops 1, 3, 5,
6. Re-rendered with lift: phone 3-6, laptop 2 and 4. Frame 0 is kept at both widths: it is the hero still's twin and
the page cross-fades the still onto it, so a lifted frame 0 would flash at the hand-off.

## Status (12-23 4:00 PM ET, honest remainder)

- Phone 390: n 0-316 rendered or kept, every frame clear-zone luma >= 28 (luma.json). n 317-420 (104 frames: end of
  travel 5, stop 6, pull-back) are still W12 stand-ins marked provisional; the committed min luma 14.6 is in that range.
  Frames 291-299 carry a lift that differs from the plan by under 5% (shop_flight_stale.py --rel 0.05 = 0); kept.
- Laptop 1280: not started, 320 frames to render (stops 1, 3, 5, 6 kept).
- Why: restarted 10:48 AM; five lock requests (30 min each) returned exit 3 behind 2ndprime's release focus, then the
  coordinator's 1:50 PM HOLD (Mac swap 8.6/9.2 GB) killed the chain. No new frame rendered today; manifest unchanged.
- Resume after GO: /private/tmp/claude-501/w14/run-all2.sh (frames on disk are skipped; phone ~27 min, laptop 75-90 min
  of lock time).
