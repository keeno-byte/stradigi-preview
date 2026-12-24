# w8 proof: the live viewer shows the bake (round 3)

Final run: `p7.json` (code at the commit that adds this file). Harness: `run.mjs` (one Chrome for Testing,
one width at a time, localhost copy of wi2's site + these world files via `sync.sh`), `sheet.py`.

| Check | Result (p7) |
|---|---|
| Frame test, 40 scroll positions x 2 widths (not-blank: central-60 % mean >= .03 and std >= .03; no-streak: gx/gy >= .25, thresholds calibrated on w7's 16 stills) | **0 / 80 fail**. Lowest mean .037 (1280) / .0302 (390, the over-the-roof frame: near the line); lowest gx/gy .377 / .335 |
| 4x CPU, 390 phone, load + full-page wheel scroll | frame p95 **18.4 ms**, longest task **62 ms**, 0 tasks over 100 ms, mode live, DPR 1.5 |
| textureBytes (GPU, mips counted) | **47,884,971** laptop (2K lit+dark pair + env) / **14,330,539** phone (1K pair) at first frame; 22,559,539 on the phone once the two exterior plates are in |
| Heavy requests before first scroll | 0 (three, GLTF, .glb, lightmaps, cameras JSON) at both widths |
| WebGL contexts / canvases | 1 / 1 at both widths; 0 console errors or warnings |

Contact sheets live (left/top) vs w7's Cycles still: `sheet-p7-1280.jpg`, `sheet-p7-390.jpg`. Page-on-top reads
at 8 positions: `read-p6-*.jpg` (p7 identical code path, shots in `shots/p7-read-*.jpg`).

History: p1 street view black (9+10 blank frames) -> exterior plates; p2 S a third of the still's size -> w7's
0.25 scale; p3-p5 read shots were mid smooth-scroll (base.css `scroll-behavior: smooth`) -> harness scrolls
`instant`; p4 S hidden at every 390 station -> w7's in-room s_390 rests; p6 guard shrank the 1280 s5 S -> 0.75 radius.

Not verified here: a real iPhone; a blind critic on the six pairs (the judge's "done when"); idle-machine timings
(load average was ~20 on 8 cores for every run).
