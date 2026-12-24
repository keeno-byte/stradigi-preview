# w15 proof: no half-states (FINAL-JUDGE-R5 round-6 gap)

Branch wild-w15 (off wild-int5 4bde830, wild-w14 merged at 7fd922a: the 3x manifest, 421 frames per width).
Code: js/flight-scrub.js, css/station.css, index.html #critical. Nothing pushed or published.

## What changed
- draw() blits exactly ONE whole frame (round of the camera position), never two with alpha. `window.__flight.drawn` holds the indexes blitted on the last paint.
- Rest rule: with no scroll event for 120 ms the goal becomes the nearest whole frame. The camera lands on it, the hero poster lands at 0 or 1, and each station's words land at 0 or 1 (a fixed 140 ms ease-out). Commit 13be318 also snaps the camera once it is within half a frame of the goal while resting.
- Hero: the intro's first 35 % holds frame 0 while the poster fades (f from -1 to 0), so it is gone before frame 1 can be drawn.
- Words are at full opacity for the whole dwell and fade only inside travel (the last/first third of the adjacent travel).
- All frame numbers come from the manifest (segments, then dwell). The scroll split comes from CSS `--dwell-u` / `--travel-u`, so the page is the same length with 241 or 421 frames, and a 3x travel steps about 4 px per frame on a laptop. W14 "provisional" frames (W12 stand-ins listed as missing but present on disk) are drawn rather than held.
- Still tier (no JS / reduced motion) now points at the 3x dwell-end frames (58, 116, 174, 232, 290, 348).
- Decode window: BEHIND 14 + AHEAD 40 (55 frames), KEEP 60; cachedMax measured 60. Nothing is fetched before the first scroll (unchanged). No new wheel, touch or key handlers.

## Numbers (batch 1, run 10:13-10:28 under heavy-lock; rest.mjs, verify.mjs, contrast.py)
| Check | 390 | 1280 |
|---|---|---|
| Resting positions showing exactly one frame (48 seeded, instant scrollTo + 300 ms), W14 manifest | 48/48 | 48/48 |
| Same, W12 manifest (241 frames, served from wi5) | 48/48 | 48/48 |
| Words at exactly 0 or 1 at rest (both manifests) | 48/48, 48/48 | 48/48, 48/48 |
| Drawn frame equal to the goal frame at 300 ms (W14 / W12) | 45 / 43 | 46 / 44 |
| Word opacity at every dwell stop (first, middle, last frame of all 6 dwells) | 18/18 at 1 | 18/18 at 1 |
| Station text contrast on real pixels, 144 boxes | worst 8.51:1, none under 4.5 | |
| Overflow at 360/390/768/1280/1920 | 0 everywhere | |
| CLS (slow 4G, 9 s) | 0 | 0.0355 (hero `.glass-copy::before` at 1.1 s; identical in w13 v1, so not caused by this change) |
| Frame p95 at 4x CPU, phone swipes | 18.4 ms (draw p95 0.6 ms, 0 long tasks, 0 stuck swipes) | |
| Space / End / Home | Space +680, End reaches bottom, Home to 0 | Space +692, same |
| Rail dots land in the dwell with words at 1 | | 6/6 (frames 37, 95, 153, 211, 269, 327) |
| Console errors | 0 | 0 |
| Reduced motion / no JS | 6 stills shown, stage hidden, 898 words, 38 links | |

Where the drawn frame was not the goal at 300 ms, it was the adjacent whole frame while the camera finished its glide (for example drawn 229, goal 230, camera at 229.41). That is still one clean frame. Commit 13be318 closes the gap, and run2 re-measures it.

One hero sample per manifest at the very top of the flight (scroll 0.3 % in) read hero opacity 0.995 (W14) or 0.43 (W12) at 300 ms: the poster was still gliding toward fully on. The poster and frame 0 are the same camera, so it is not a doubled S. It still counts as a half-state, and the 13be318 snap is meant to close it. See run2.

## Run2 (10:38-10:41, code 13be318, both manifests)
Exactly one frame: 48/48 at both widths with both manifests. Words at 0 or 1: 48/48 everywhere. Hero at 0 or 1: 48/48 except one W12 phone sample at 0.3 % (0.425). Drawn frame equal to the goal at 300 ms: W14 45 and 46, W12 43 and 44. Each miss is the adjacent whole frame, with the camera 0.55 to 0.7 short (229.4 against 230). This repeats exactly from run to run. The camera glide only advances per rAF tick, so in a busy tab it is still short of the goal at 300 ms, and the 0.5 snap never fired. e7681cc widens the rest snap to 1.5 frames, which should cover every miss above and the hero sample (-0.45 against -1). run3 below confirms it. Dwell-stop words: 36/36 at full opacity.

## Run3 (11:54-11:57, code e7681cc, both manifests): the final numbers
w14 390 last 420 oneFrame 48 settled 48 near 48 errors 0  
w14 1280 last 420 oneFrame 48 settled 48 near 48 errors 0  
contrast 390 1@34 1@46 1@58 1@92 1@104 1@116 1@150 1@162 1@174 1@208 1@220 1@232 1@266 1@278 1@290 1@324 1@336 1@348  
contrast 1280 1@34 1@46 1@58 1@92 1@104 1@116 1@150 1@162 1@174 1@208 1@220 1@232 1@266 1@278 1@290 1@324 1@336 1@348  
rest w14 exit 0  
w12 390 last 240 oneFrame 48 settled 48 near 48 errors 0  
w12 1280 last 240 oneFrame 48 settled 48 near 48 errors 0  
rest w12 exit 0  

Every resting position settled: one frame, drawn equal to the goal, hero and words at exactly 0 or 1. Dwell stops: words at 1 on all 36.

## Honest look at the stills (rest-w14-*.jpg, 12 per width)
- 1280 f19 (mid first travel): one S over the shelves, no words, clean. There is a faint lighter rectangle near the middle shelf, which is in the render itself.
- 1280 f280 (Productivity Powerhouse dwell): words fully on, one S over the breaker box, clean.
- 1280 f405 (pull-back): the storefront is clean, and the left 40 % is near-black by design (the clear zone).
- 390 f9 (first travel, through the glass): sign and room, one S, clean.
- Still dim overall, as R5 said. The laptop travels are W12 stand-ins repeated three times each (stepped, not smooth) until W14 renders them.

## Not done / gaps
- Keyboard: the "See the six systems" tab stop is off-screen when focused at both widths (tabBad 1; was 52 in w13). It is outside this gap and still open.
- 1280 CLS 0.0355 from the hero glass card (existing before w15).
- No real iPhone pass, no fresh blind critic count of doubled objects (the critic is the hub's to run).
