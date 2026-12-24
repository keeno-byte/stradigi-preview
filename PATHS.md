# PATHS.md: every path of index.html, walked or not (FGL Round 0.5, 2026-12-12)

Rule G-PATHS: `node ~/super-brain/scripts/path-coverage-check.mjs PATHS.md` exits 0 only when every row reads PASS with an existing, non-empty evidence file (path relative to this file). Blank = unwalked = FAIL. `walked-by` names who or what walked it (battery, Simulator, his phone). Result and Evidence are the two columns the checker needs.

## Sections (page order)

| id | what | how to reach it | walked-by | Result | Evidence |
|---|---|---|---|---|---|
| S0 | Header + phone menu (index.html:307-334) | load at top; tap hamburger at 320; scroll 200 px with menu open | | | |
| S1 | Opening (hero frame-scrub pin, `#journey`) (index.html:337-379) | scroll 0 to 1900 px of pin, down and back up | | | |
| S2 | Chaos to system dissolve pin (index.html:385-405) | scroll through the 620 px pin, down and back up | | | |
| S3 | Who we help (four cards) (index.html:407-444) | scroll past S2 release | | | |
| S4 | Plane band (Three.js) (index.html:446-449) | scroll through the band | | | |
| S5 | How it works (three steps) (index.html:451-475) | scroll past S4 | | | |
| S6 | Crane band (six systems pin) (index.html:477-498) | scroll through the pin, down and back up | | | |
| S7 | The Stradigi Success System (six cards, `#systems`) (index.html:500-536) | scroll past S6 release; tap each card | | | |
| S8 | Operator band (`#about`) (index.html:538-554) | scroll past S7 | | | |
| S9 | Trust spotlight + testimonial row (index.html:556-589) | scroll past S8; swipe the row | | | |
| S10 | Pricing (`#pricing`) (index.html:591-617) | scroll past S9; odometers roll | | | |
| S11 | The mark in your hands (drag to spin) (index.html:619-633) | scroll past S10; drag the mark | | | |
| S12 | Contact + footer (`#contact`) (index.html:635-691) | scroll to bottom; tap Book / Call | | | |

## Seams (every section boundary)

| id | what | how to reach it | walked-by | Result | Evidence |
|---|---|---|---|---|---|
| S0-S1 | Seam between S0 and S1: no hard colour jump, no doubled layer, no blank band while a pin engages or releases | scroll down and up across the boundary, slow and flick, at 320 and 440 and 1440 | | | |
| S1-S2 | Seam between S1 and S2: no hard colour jump, no doubled layer, no blank band while a pin engages or releases | scroll down and up across the boundary, slow and flick, at 320 and 440 and 1440 | | | |
| S2-S3 | Seam between S2 and S3: no hard colour jump, no doubled layer, no blank band while a pin engages or releases | scroll down and up across the boundary, slow and flick, at 320 and 440 and 1440 | | | |
| S3-S4 | Seam between S3 and S4: no hard colour jump, no doubled layer, no blank band while a pin engages or releases | scroll down and up across the boundary, slow and flick, at 320 and 440 and 1440 | | | |
| S4-S5 | Seam between S4 and S5: no hard colour jump, no doubled layer, no blank band while a pin engages or releases | scroll down and up across the boundary, slow and flick, at 320 and 440 and 1440 | | | |
| S5-S6 | Seam between S5 and S6: no hard colour jump, no doubled layer, no blank band while a pin engages or releases | scroll down and up across the boundary, slow and flick, at 320 and 440 and 1440 | | | |
| S6-S7 | Seam between S6 and S7: no hard colour jump, no doubled layer, no blank band while a pin engages or releases | scroll down and up across the boundary, slow and flick, at 320 and 440 and 1440 | | | |
| S7-S8 | Seam between S7 and S8: no hard colour jump, no doubled layer, no blank band while a pin engages or releases | scroll down and up across the boundary, slow and flick, at 320 and 440 and 1440 | | | |
| S8-S9 | Seam between S8 and S9: no hard colour jump, no doubled layer, no blank band while a pin engages or releases | scroll down and up across the boundary, slow and flick, at 320 and 440 and 1440 | | | |
| S9-S10 | Seam between S9 and S10: no hard colour jump, no doubled layer, no blank band while a pin engages or releases | scroll down and up across the boundary, slow and flick, at 320 and 440 and 1440 | | | |
| S10-S11 | Seam between S10 and S11: no hard colour jump, no doubled layer, no blank band while a pin engages or releases | scroll down and up across the boundary, slow and flick, at 320 and 440 and 1440 | | | |
| S11-S12 | Seam between S11 and S12: no hard colour jump, no doubled layer, no blank band while a pin engages or releases | scroll down and up across the boundary, slow and flick, at 320 and 440 and 1440 | | | |

## Features (plan section 5; engines: Playwright WebKit with touch, iOS Simulator, his phone)

| id | what | how to reach it | walked-by | Result | Evidence |
|---|---|---|---|---|---|
| F-a | Hero pin and scrub* (starred) | S1: vertical up/down/reversal mid-pin, diagonals 10/30/45, axis-drift, 1 s/medium/flick, start on canvas/copy/blank/edge, tap CTAs, long press | | | |
| F-b | Dissolve pin* (starred) | S2: same gesture set through the 620 px pin | | | |
| F-c | Plane band | S4: vertical up/down, flick through band, start on canvas | | | |
| F-d | Crane pin* (starred) | S6: same gesture set, six names light one at a time, tap relay chip | | | |
| F-e | Scrubbed entrances | S3, S5, S7-S12 (`cx-*`, drift, cards): slow/medium/flick and reversal | | | |
| F-f | Odometers | S10: scroll in at slow and flick speed; three prices read right | | | |
| F-g | The drag mark* (starred) | S11: horizontal drag spins; vertical and diagonal drags scroll the page; start on mark, container, blank, edge | | | |
| F-h | Menu | S0: tap toggle, tap link, small scroll, big scroll, tap again (F20 sequence) | | | |
| F-i | Testimonial row (horizontal) | S9: horizontal swipe, vertical swipe starting on a card, diagonal | | | |
| F-j | Form with keyboard open | S12 and contact.html form: focus a field, keyboard up, scroll, dismiss | | | |
| F-k | Page top and bottom rubber band | S0 at top and S12 at bottom: overscroll up/down, toolbar collapsed and open | | | |
