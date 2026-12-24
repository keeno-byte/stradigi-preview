# w13 proof (round 5: one flight)

Local only, branch wild-w13. Harness: `verify.mjs` (Chromium for Testing 1234 + WebKit 2336), `shot.mjs`/`run-shots.sh`, `lh.sh` (Lighthouse), `contrast.py`. Every run went through `heavy-lock.sh run stradigi`.

| Check | Result | Source |
|---|---|---|
| Phone CLS (Lighthouse) | 0 (was 0.389) | lh-phone.json |
| Desktop CLS (Lighthouse) | 0 | lh-desktop.json |
| Own layout-shift trace, slow 4G | 390: 0; 1280: 0.0355 (hero column, t=1115 ms) | v1/checks.json cls |
| Lighthouse performance | phone 100 (LCP 1654 ms, TBT 0), desktop 100 | lh.log |
| Check 7, slow 4G, median of 3 | 390 poster 880 / headline 784 ms; 1280 poster 820 / headline 772 ms; 0 heavy requests before scroll | v1 paint |
| p95 frame at 4x CPU, 390 | 18.5 ms; draw p95 0.3 ms; 0 long tasks; heap 16.8 MB; at most 60 frames decoded | v1 perf390x4 |
| Overflow 360/390/768/1280/1920 | 0 at all five, 0 console errors, 0 targets under 44 px | v1 layout |
| Space / wheel / End / Home | moved 680-692 / 400 px, End reaches the bottom, Home goes to 0, 0 stuck swipes in 17 | v1 keys, perf |
| Rail dots | land on frames 15, 51, 87, 123, 159, 195 (dwell start + 3), words at opacity 1 | v1 keys 1280 rail |
| Contrast on the actual pixels | 48 text boxes, 6 dwells x 2 widths, worst 8.75:1 | v2 + contrast.py |
| Reduced motion / no JS | 6 lit stills, stage hidden, 898 words, 38 links, 0 errors | v1 rm, nojs |
| WebKit 390 (2336 build) | 0 page errors (round 4's ResizeObserver error: the observer is gone), 0 overflow | v2 webkit390 |

Stills at 8 flight points: r3/ (sheet-390.jpg, sheet-1280.jpg).

Changes from the brief:
- Frames load as a sliding window around the camera (10 behind, 34 ahead, at most 60 decoded) rather than 5 fixed chunks. Same goal (bounded memory, nothing before first scroll), and a fast scroll fills the frame under the camera first.
- Tab check: the first pass flagged 56 stops as off-screen. That was base.css smooth scroll still moving at 60 ms. With 900 ms it is 1 per width: the skip link right after Home. A direct focus test (v2 six) shows both "See the six systems" links on screen.

Not verified: a real iPhone, motion on video, a blind critic.
