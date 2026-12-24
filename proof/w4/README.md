# W4 proof: round 2 shop material, light and object pass (Stradigi, local only)

Script: `tools/blender/shop.py` (Blender 5.3.1, Cycles, OIDN, seed 7). Lightmap packer: `tools/blender/shop_lightmap_pack.py`.
Every heavy run went through `heavy-lock.sh run stradigi ...`, one at a time.

## Renders and bakes (measured; times from the logs in this folder)

| Pass | What | Time |
|---|---|---|
| syn | 10%, 4 spp, build check | 2 s total |
| smoke 1-7 | 50% (smoke 2 at 25%), 64 spp, both cameras | 21-23 s (1280), 31-35 s (390) |
| final 1 | 1280x800 + 780x1688, 320 spp | 177.6 s + 351.3 s |
| final 2 (`final2-*.webp`) | wetter pavement, warm far-window reflections | 176.2 s + 361.0 s |
| final 3 (`final3-*.webp`) | reflections blurred and dimmed so they sit on the glass | 187.7 s + 369.9 s |
| final 4 (shipped `assets/img/shop-still-*.webp`) | wetter pavement, stronger sign pool | 197.1 s + 419.4 s |
| bake test | 512 px, 16 spp, both states | 25.6 s + 24.4 s |
| bake | 2048 px, 64 spp: lit 517.0 s, dark 508.8 s; batch total 1571 s with final 2 | `bake.json`, `batch.done` |

## What changed against the R1 judge's tells

| R1 tell | R2 change (shop.py) |
|---|---|
| brick one flat repeating texture, no mortar depth | Brick node with two far-apart per-brick tones, soot and rain-streak noise, mortar set 8 mm back by a real-distance bump; raked by the streetlamp from the right |
| sign a flat white board, no glow | 2.3 m lit box: deep navy face glowing faintly, the official logo PNG (pixels untouched) lit in its own colours, a chipped dark frame, an area-light spill onto the pavement |
| every frame the same blue-grey, no wear | near-black navy gloss with grey primer showing at chipped arrises (Bevel-node edge mask x noise); brass door plate and kick plate |
| glass reflects nothing | glossy coat on the pane by facing ratio, smudge-roughened; warm lit windows with glazing bars across the street mirror in it |
| S bigger than the counter | S at 0.48 m over a 2.8 m counter, hung 0.25 m above it as the blue key light |
| loose fog on the floor | uniform thin haze inside (0.02) and on the street (0.003) |
| objects unrecognisable | phone with lit screen and red line lamp; five lit stars; switchboard with amber lamps and three-colour cords; ledger on a sloped stand, ruled and columned, blank; breaker panel, door open, blank labels, green lamp, its own pendant; table with two chairs and two mugs |
| headline over the sign | 1280: shift_x -0.26 leaves the left ~40% unlit; sign right of centre. 390: shift_y +0.14 leaves the top third dark brick; sign at ~33-43% height |

## Honest verdict (my own eyes on the finals; not a blind critic)

Reads as a shop at night at both widths. With labels hidden I would expect a critic to name the stars sign, the open
ledger, the desk phone and the table with two chairs; the switchboard (lamp grid and cords) is a maybe, and the
breaker panel is the weakest (a small lit panel on the back wall). Not yet done: the chipped paint is invisible at
this scale; the pavement shows sheen but no clear puddle image of the window; the left 40% at 1280 is near-black
(chosen for the headline, but a critic could call it a void); the lightmaps were baked before the last two
exterior-only tweaks (spill, far windows), which touch only facade faces. No blind critic has run on these.
