# W7 proof: round 3, the live room must match the still (Stradigi, local only, nothing pushed)

Script: `tools/blender/shop.py` (Blender 5.3.1, Cycles, OIDN, seed 7). Packer: `tools/blender/shop_lightmap_pack.py`.
Every Blender run went through `heavy-lock.sh run stradigi ...`, one at a time (machine gate 3, swap RED all run).

## Runs (measured)

| Run | What | Time |
|---|---|---|
| smoke 1 (`sheet1.jpg`) | 25%, 24 spp, all 16 cameras | 39 s |
| bake test 1 | 512 px, 16 spp, COMBINED, 400 objects baked one by one | 273 s lit + 267 s dark |
| smoke 2 (`sheet2.jpg`) | after camera/door fixes | 41 s |
| bake test 2 (`baketest2-pair.jpg`) | same bake through ONE joined proxy object | 3.6 s + 3.3 s (75x faster) |
| route check | build + S placement + route, no render | 2.5 s |
| **bake** (`bake.json`, `lit-2048-view.jpg`) | 2048 px, 128 spp, COMBINED, both states, + GLB + webp | lit 348 s, dark 406 s, batch 768 s |
| hero stills | 1280x800 and 780x1688, 192 spp | ~210 s + ~325 s |
| station stills run 1 | s1 with the room haze: 1280 330 s, 390 515 s; stopped (projected past the deadline) | |
| station stills run 2 | haze-free, 192 spp: s1 1280 351 s, s1 390 282 s, s2 1280 600 s; stopped (CI on the same CPU) | |
| station stills run 3 | the other 11 at 128 spp, adaptive 0.03, OIDN, 1280s first | 1318 s (about 70-210 s each) |
| station stills runs 4-6 | s6 1280 again: run 4 S still behind chair one's spindles (152 s for both widths); run 5 hand-placed S landed behind chair two's rail (65 s); run 6 S out of frame over the camera's shoulder (63 s), shipped | |

## What changed (each tied to a named round-2 defect)

| Defect (FINAL-JUDGE-R2 / C2) | R3 change |
|---|---|
| live room "flat orange toy", lightmap was irradiance only | COMBINED bake (albedo, diffuse, glossy, transmission, emission) saved through the still's AgX/exposure: the texel IS the still's colour. Viewer recipe in `assets/3d/shop-lightmap-README.md` (MeshBasicMaterial, uv1, no lights, no second tone map) |
| "primitive phone" | bowed handset on two cradle prongs, 12-key pad, coiled cord, lit screen, red line lamp |
| "breaker panel not recognised" (time-card rack / key rack) | bigger pale galvanised box, yellow lightning-bolt warning triangle (symbol, no words), red main-disconnect lever, conduit top and bottom, two rows of 7 breakers with blank labels, door at 100 degrees |
| "second chair not singled out" | bentwood chairs (turned splayed legs, bowed top rail, spindles, leg ring); chair 2 directly opposite chair 1, pulled out and turned 28 degrees to the glass, blue cushion and its own blue mug with a handle |
| "glass sheet over the ledger unexplained", "fog band over the ledger" | ledger glass removed; oxblood cover (green read as "a till"); red ribbon bookmark; station stills haze-free |
| five-star sign | warm lit frame tube around the board, dimmer than the stars |
| station 2 streak smear, camera through geometry | station 2 (the stars sign) is now read from the pavement through the glass, 2.6 m back; every camera's clearance and centre-ray first hit are in `shop-cameras.json` |
| "S cutting into the chair back", "S cut by the screen edge" | S placed per view by search: pushed 0.45 m clear of every mesh first, then kept only if wholly in frame, off the object's projected box and in sight of the lens. At s6-1280 no search point cleared the chair backs: the S steps out of frame there (`S_OVERRIDE_1280`) |
| world stops halfway (M5 needs dark windows) | two-storey facade with 10 dark upper windows and two dark neighbour shopfronts; `shop-street-*.webp` |

## Numbers

| Asset | Size |
|---|---|
| `assets/3d/shop-room.glb` (400 nodes, 400 primitives, all with TEXCOORD_1) | 3,346,024 B (cap 3.5 MB) |
| `shop-lightmap-lit.webp` / `-dark.webp` (2K) | 202,744 / 122,234 B |
| `shop-lightmap-lit-1k.webp` / `-dark-1k.webp` | 87,152 / 52,302 B |
| station stills 1280 / 390 (6 each) | 34-76 KB each |
| `shop-still-1280/390.webp`, `shop-street-1280/390.webp` | 29.8 / 49.7 KB, 31.2 / 24.8 KB |
| S route (`shop-cameras.json`) | 197 points, min clearance 0.442 m, 0 segments through geometry |

Lightmap orientation checked against the GLB: sampling the lit 2K map at each vertex's TEXCOORD_1 with flipY=false
gives the stars 254/255, the breaker lamp 251 and the switchboard lamps 253 (flipped: 80, 79, 4).

## Honest verdict (my eyes, not a blind critic)

Six station stills read as one place with the hero (same bake scene, same exposure). Per object, with labels hidden:
- **Phone (s1)**: desk phone on a counter, bowed handset on its cradle, keypad, lit screen, red lamp. Yes.
- **Five-star sign (s2)**: lit frame, five separate stars, read through the glass from the pavement. Yes. No streaks.
- **Switchboard (s3)**: jack field, amber lamps, three colours of patch cord. Yes. The till's dark block fills the lower right of the 1280 frame.
- **Ledger (s4)**: open ruled book, oxblood cover, red ribbon, sloped stand. Yes. The 1280 S touches the far page's top corner; the 390 frame cuts the right page edge.
- **Breaker panel (s5)**: grey box, two rows of breakers, blank labels, warning triangle, red lever, conduit. Yes, the biggest gain on R2. The triangle renders black with a pale bolt, not yellow (it faces away from the key light).
- **Second chair (s6)**: blue cushion, blue mug, pulled out and turned to the glass. Yes, singled out now. 1280 has no S (by choice, above); 390 crops the table and shows a small S top right.
- Live room = still: **not proven.** There is no live viewer to compare yet (w8). What is true: the lightmap texels are the still's display colours, so a correct w8 viewer can only differ by atlas resolution (blur), glossy frozen at the normal, and the missing haze.

## Not done / gaps

- `live-vs-still.png` contact sheet: not made. w8's loader does not exist yet (wild-w8 has no commits past 6aba022).
- S clearance: the brief asked 1 m from every mesh. Not achievable in a 3.3 m room whose objects sit on a 1 m
  counter (ceiling to counter top is 2.3 m, so the middle is at most 1.15 m from both, and every station is beside
  an object). Achieved and measured: 0.442 m centre-to-surface on the whole route (about 0.2 m of air around a 0.48 m S),
  0 route segments through geometry. Recorded in `shop-cameras.json` next to the target.
- Sample counts: hero, s1 (both widths) and s2-1280 at 192 spp; the other 11 stills at 128 spp + adaptive 0.03 (brief: 192-256) to make the deadline on a CPU shared with CI.
- 390 stills are 585x1266 (1.5x of 390x844, the live DPR cap), not 390x844; hero 390 keeps R2's 780x1688.
- Atlas: the facade's 8 m x 7.3 m back faces still take a large dark share of the 2K sheet even at x0.35.
- Hero 390: the new upper-floor windows put two dark windows and pale sills in the top third where the headline sits.
