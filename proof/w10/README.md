# w10 (Round 4): six station close-ups that switch on

Source: `tools/blender/shop_stations.py` (one close-up set per station, Cycles, 16 frames dark to lit with a 6%
push-in), `tools/blender/shop_frames_encode.py` (WebP, contact strip, `assets/frames/shop-stations.json`).

Approach note: the brief said "upgrade the six hero objects in shop.py". They are built in `shop_stations.py`
instead, which execs shop.py's material helpers, so shop.py's own modes (stills, bake, GLB) stay byte-identical and
the live room keeps working. The close-up objects are new builds for a 30 to 120 cm camera, not the room's.

Frames: `assets/frames/shop-st{n}-{1280|390}-{00..15}.webp` (1280x800 and 585x1266).
`shop-stations.json` per station and width: count, size, webp quality and bytes, clear zone with its measured
mean luma on the lit frame, the object's screen centre per frame and the S's screen centre per frame
(x, y fractions, y from the top).

Contact strips: `contact-st{n}.jpg` (frames 0, 5, 10, 15 at 1280, then at 390).

Status per station: see the bottom of this file (filled at the end of the run).

## Status at hand-off (local only, nothing pushed)

All six stations rendered: 16 frames x 2 widths each = 192 WebP frames, about 4.8 MB in total (average 18 to
35 KB a frame, under the brief's 40 to 90 KB guide because most of every frame is the dark copy zone; q90 sharp YUV).
Cycles 56 spp, adaptive 0.02, OIDN with albedo+normal guides, AgX Medium High Contrast, compositor bloom on
sources over 1.0. Render time about 3 to 7 min per station for both widths on the M3 GPU (the lock queue cost
more than the renders: 10 min admission waits under a red memory gate).

Honest verdict per object (last frame looked at full size):
- 1 desk phone: reads as a desk phone with a lit cyan LCD, red lamp and glowing keypad, blue S spill on the top
  and the wall. Not a photograph: the handset is a dark mass with little shape, the keys are blank pale tiles.
- 2 five-star sign: five faceted stars come on one by one, blue neon frame, S spill on the plaster. Plausible
  lightbox; the frame itself is plain. v3 rendered: the sign now sits inside the 85% safe edge at both widths.
- 3 switchboard: lamps light left to right, brass jack rings, drooping patch cords, plug row on the shelf. Best
  atmosphere; the jack holes read shallow and the cabinet runs to ~94% of the width.
- 4 ledger: the strongest close-up. Ruled cream pages with red column rules and pencil strokes, sharp at 100%,
  page curl, banker's lamp pool. Weakness: the lamp shade reads as a flat mint card; the darker-glass fix is in the script, NOT rendered (ETA one ~7 min lock slot).
- 5 breaker panel: grey box, door open on the right with its directory card, two rows of labelled toggles, a
  YELLOW warning triangle, three pilot lamps, the red main lever swinging up. Closest to a photograph.
- 6 second chair: table, two glazed mugs with coffee, linen lamp, bentwood chair with cushion; the S hovers over
  the mugs and lights them blue. Weakness: the wood grain on v2 is a regular pinstripe (fix is in the script,
  not rendered: needs one more ~7 min slot).

Missing renders (fixes are in shop_stations.py, ETA ~7 min each under the lock): st4 v3 (shade, 390 framing), st6 v3 (grain, S off the mug).
Not done: a second iteration for every station (lock time); a live-page check (w11 owns the page).
