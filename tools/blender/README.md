# Opening film: "The standard opens"

`opening.py` builds, animates and renders the opening film (FGL Round 0 key, section 2.1) from the shipped
mark `assets/3d/stradigi-mark.glb`. The S is imported untouched; the six-piece steel ring around it is the
only new geometry. Every moving value is a pure function of film time, so the same command gives the same frames.

Blender 5.3.1, EEVEE, headless. Run from the repo root. `B=/Applications/Blender.app/Contents/MacOS/Blender`

## Commands

| Mode | Command | Writes |
|---|---|---|
| smoke (debug only) | `$B -b --factory-startup --python tools/blender/opening.py -- --mode smoke --aspect desktop --frame 90` | one 25% still, 8 samples, to the system temp folder (`--out DIR` to change) |
| lookdev | `$B -b --factory-startup --python tools/blender/opening.py -- --mode lookdev` | `assets/frames/opening-lookdev/{desktop,phone}/f001-rest.jpg`, `f090-six-open.jpg`, `f160-ring-close.jpg` at final quality |
| full desktop | `$B -b --factory-startup --python tools/blender/opening.py -- --mode full --aspect desktop` | `assets/frames/opening/f_001.jpg` .. `f_180.jpg` (1536x864), `tools/blender/opening-desktop.blend`, `desktop` key in `assets/frames/opening-anchors.json` |
| full phone | `$B -b --factory-startup --python tools/blender/opening.py -- --mode full --aspect phone` | `assets/frames/opening-mobile/f_001.jpg` .. `f_090.jpg` (540x960), `tools/blender/opening-phone.blend`, `phone` key in the same anchor file |

Lookdev and full renders are heavy jobs: run them through `heavy-lock.sh run <window> <max_s> -- <command>`
with `run_in_background`. `--quality N` overrides the JPEG quality (defaults: desktop 74, phone 64, lowered in R2 so the close-up sets stay no heavier than baseline) when a
frame set lands over budget: desktop set 14 MB or less, phone set 6 MB or less, poster frame 200 KB / 80 KB or less.
`--frame` in smoke is a desktop-timeline frame (1..180); on phone it maps to the matching phone frame.

## Timeline (desktop frames; phone plays the same beats over 90 frames)

| Frames | Beat | What moves |
|---|---|---|
| 1 | Rest / poster | Mark in a closed steel ring, yaw -45 degrees, on a near-mirror floor |
| 1-50 | One | Quarter turn (-45 to +45) and one light strip sweeping left to right across the steel |
| 54-95 | Six | Pieces 1..6 unlock in turn (3 frame stagger), lift out, up and forward, tilt through the key light; a hard-edged spot pool opens on the floor under them. Labels ride the pieces (scroll 30-57%) |
| 92-128 | Fly-through (R2) | Camera flies into the open ring: distance to `near`, lens widens to `lens_near`, a small orbit and a drop toward the equator, while the pieces flare out and toward the lens so they rush past the frame edges |
| 128-134 | Inside | Hold inside the ring |
| 134-166 | Out | Camera pulls back out as the pieces rejoin (locked by 160); one hard specular strip crosses the steel right to left, 138-160 |
| 158-180 | Unlimited | Light ring draws on 158-170 then settles, mirrored in the floor; green glint 166-179 (gone before 180) |

## Anchor file

`assets/frames/opening-anchors.json` is `{"desktop": {"piece1": [[x, y], ...180], ...}, "phone": {... 90}}`.
x and y are 0..1 of the frame with the origin at the **top-left** (CSS order). piece1 is the top piece, then
clockwise as the camera sees the ring. Each point is just outside the piece's outer edge on its front face.

## Measured time (M3, 16 GB)

Smoke still (384x216): 4.3 s cold (first run compiles shaders), 0.3-0.4 s warm at 8 samples, 0.7 s at 64.
Estimate at final quality (64 samples): about 6-8 s per desktop frame, 2.5-3.5 s per phone frame, so about
20-25 min for the desktop set and about 5 min for the phone set. Re-measure from the `FULL_DONE` line.
