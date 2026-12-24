# w12 (Round 5): one continuous Cycles camera flight through one room

Answer to FINAL-JUDGE-R4 ("the frames only fade: nothing travels; six stops read as six props, not one shop") and
C4-PLACE ("close-ups were single props on near-black with no wall, floor or neighbour").

Source: `tools/blender/shop_flight.py` (scene + flight + render), `tools/blender/shop_flight_encode.py` (WebP,
manifest, contact strips, this file's status block), `tools/blender/shop_flight_chain.sh` (lock-sized chunks,
encode + commit after each).

## How the room is assembled

- `shop.py`'s `build()` makes the street, brick facade, wet pavement, storefront, room shell, shelving, counter,
  till, pendants, plant and coat stand exactly as the hero still. Its small room-scale props for the six systems
  (and the old S rig and the haze volumes) are removed.
- W10's six close-up builds (`shop_stations.py`) are placed in the room at real scale, each on a real surface,
  with their per-set backing walls and slabs deleted so the room's own walls, floor and neighbours show:
  1 desk phone on the shop counter (till and the back shelves behind it); 2 five-star lightbox on the back wall
  above the stock shelves; 3 switchboard on the left wall on a wooden console; 4 ledger and banker's lamp on a small
  clerk's desk behind the counter; 5 breaker panel on the back wall right of the shelves; 6 round table, two mugs,
  lamp and bentwood chair inside the door on the rug, its pendant moved over it.
- Light floor: the pendants stay on (dimmed to 40 W so each object's switch-on still reads), a cool fill just
  inside the glass stands in for the street glow, a warm bounce under the ceiling lifts the back of the room.

## The flight (241 frames per width)

Frame 0 = the hero still's camera (`shop.py` CAMS 1280 / 390, same lens and shift) for the page's cross-fade.
1-11 push in through the right-hand pane. Then per object a 24-frame dwell (12-36, 48-72, 84-108, 120-144,
156-180, 192-216) with 12 travel frames between; 217-240 pull back out through the door glass to the street
while the neighbours' windows light one by one. The camera is one non-uniform Catmull-Rom spline in frame time;
inside a dwell it only pushes along its approach line and holds aim, lens and framing (object at W10's screen
point: x 0.63-0.67 at 1280, y 0.31-0.33 at 390, so w13's copy zones stay clear).

The S is one blue light that flies the route: it leaves each object 4 frames before the camera, arcs over what lies
between, and lands 2 frames into the next dwell; the object acts from its landing. Its point light sits 16 mm
behind the shell as seen from the lens every frame.

Actions: phone keypad and LCD light, red lamp pulses at ring cadence, handset jumps in the cradle; stars light
one by one with spill on the wall; the three patch cords slide into their jacks one by one while the lamp row
lights left to right; the banker's lamp comes on and the pen lifts and writes seven ruled rows of abstract strokes
(particulars and a cash column, no figures); the red main lever swings up, the twelve toggles flip in a row,
pilot lamps light; the table lamp comes on, steam rises from the cream mug and the S settles over the mugs.

Manifest: `assets/frames/shop-flight.json` (frame count, sizes, dwell and travel ranges, clear-zone mean and p95
luma per frame, darkest 64 px cell per frame, object and S screen centres per frame, bytes, render seconds).

Grade: the encoder applies a night-blue toe lift (black -> about RGB 7/9/16, gone by the mid-tones) so no frame
has a black region; the 390 pass measured its darkest 64 px cell at 0-3 of 255 before it, 9-12 after.

Render: Cycles, OIDN (albedo + normal), adaptive 0.02, AgX Medium High Contrast at the hero still's exposure
0.6, compositor bloom over 1.0. 390 at 48 spp (about 12 s a frame, exterior frames about 20 s). 1280 at 40 spp
(about 22 s a frame under the memory-red gate): the lock was shared with two other windows (one at a higher
tier) and every slot cost 20-40 min of queue, so the laptop width ran as one widened slot, which heavy-lock
stopped at its 3000 s max hold after frame 137 (02:57). A second slot from frame 138 was queued behind cdh and
stopped at the 03:30 deadline; the 1280 missing range in the status block below is the honest remainder.
To finish: `FL_SKIP=1 heavy-lock.sh run stradigi 3000 -- Blender ... shop_flight.py -- --width 1280 --frames
138-240 --out DIR --samples 40`, then `shop_flight_encode.py DIR 1280` (the encoder only adds what exists).

## Honest look (390 contact strip read at every chunk; frames read full size)

Works: it is one shop. Every close-up has the room around it: the phone on the counter with the till, shelves,
ledger desk and breaker panel behind; the sign over the stock shelves; the switchboard on the wall; the ledger on a
desk with the floor and the counter edge; the breaker beside the back doorway under a pendant; the table on the
rug with the counter behind. Frame 0 matches the hero still's camera; the pull-back (217-240) shows the whole lit
room (sign, phone, breaker, table) before it leaves through the door glass and the neighbours' windows light.
The S stays blue with its chrome rim (light 16 mm behind it from the lens), the phone has a body and printed keys,
the breaker door card has printed directory lines, the stars light one by one, the pilot lamps and toggles act.

Weak, named:
- Wood: no moire left on the floor after two passes, but the furniture grain still reads as broad bands on the
  counter panels and the wainscot (wave texture, not a scanned grain), and the 390 switchboard console
  (84-108) and table top (192-240) were rendered before their fixes (painted console, finer table grain): their
  redo slot (`.w12png/table390.sh`) timed out twice in the lock queue. The 1280 width has both fixes.
- The 390 travel frames 80-83, 109-119 and 145-155 predate the aim fix (aim turns to the next object first), so
  mid-travel they look at floor and shelf; 37-47 and 73-79 and all of 1280 have it.
- The banker's lamp shade from above is still a flat green card with specks; the pen writes, but at 390 the strokes
  are faint grey lines, not ink you would read at a glance. Steam over the mug only shows against the lamp.
- Stock on the shelves is plain coloured blocks (toy tell, C4); the five-star sign is small in the 390 frame because
  W10's 390 camera is wide to fit a 66 cm board in portrait.
- The S leaves each object 4 frames before the dwell ends, so the last 3-4 frames of each dwell have the S outside
  the central 70% (by design: it leads the camera).
- Last frame (240): the lower 38% is the dark wet street (quiet for copy) and the top corners are night sky.

<!-- status -->
## Status (written by shop_flight_encode.py after every chunk)

- 1280: 241/241 frames done (0-240); missing: none; mean 33 KB/frame, total 8062 KB; render mean 18.7 s/frame
- 390: 241/241 frames done (0-240); missing: none; mean 29 KB/frame, total 7090 KB; render mean 11.8 s/frame
