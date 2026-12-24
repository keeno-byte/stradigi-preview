# W1 proof: the night shop still (Round 1 kill gate)

Script: `tools/blender/shop.py` (Blender 5.3.1, Cycles on Apple M3 GPU, OIDN denoise, seed 7, deterministic).
Scene file: `tools/blender/shop.blend` (about 4.4 MB, no packed images; the logo PNG and mark GLB load from `assets/`).

## Renders and times (measured, from the logs here)
| Pass | What | Time |
|---|---|---|
| smoke 1-2 | 25%, 48 spp, both cameras | 1.7 s (1280), 2.3 s (390) |
| smoke 3-10 | 50%, 48-64 spp, fixes one by one (see the comments in shop.py) | 6-12 s each |
| final pass 1 (`pass1/`) | 1280x800 + 780x1688, 256 spp | 52.9 s + 87.1 s |
| final pass 2 (`pass2/`) | same, after furniture, reflections, grain | 68.3 s + 106.6 s |
| final pass 3 (shipped `assets/img/shop-still-*.webp`) | same, reflections and sign tone tuned | see `final.log` TIMES line |

The phone still is 780x1688: the 390x844 portrait camera at 2x device pixels.

## What each smoke caught
1. The S key light sphere rendered as a white moon; world light washed the room grey; streetlamp puddle blob.
2. The rim card faced the lens: a white disc behind the S.
3-6. The S still read as a pale coin. Cause, found by a red-tint diagnostic: Cycles draws point lights as
   spheres to camera whatever the ray-visibility flag says. Fix: radius 0.
8. Sign frame z-fought the logo plane (black wedge across the wordmark).
9. Counter grain read as vertical curtains; reflections across the street added so the glass reads as glass.
10. The S sat on the counter like a trophy: raised to 1.8 m so air shows under it.

## Room GLB
`assets/3d/shop-room.glb` (about 1.4 MB, 315 nodes, no S, no street). Node names are `<system>__<part>` for
system objects; every node also carries `system` in glTF extras. `assets/3d/shop-objects.json` lists them.
Systems: smart-automation (phone), authority-builder (star sign), business-engine (switchboard),
financial-clarity (fogged ledger, ruled and blank), productivity-powerhouse (breaker panel),
growth-mentorship (second chair). Everything else is `room`.

## Gaps, said out loud
- The breaker panel (right wall) sits outside both camera frames; it exists in the GLB for the live scene.
- 315 nodes is unmerged: w2 may want one mesh per system to keep draw calls down.
- Not checked on a real iPhone or in a browser; these are stills.
