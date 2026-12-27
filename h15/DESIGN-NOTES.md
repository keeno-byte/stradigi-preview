# /h15/ design notes (lead S)
## Desktop-only by choice (G8 effect parity)
Each of these exists on desktop only. On phones the same information is shown without the motion, by choice.
| Effect | Where | Why desktop-only by choice |
|---|---|---|
| Hero system console: six rows lit one at a time (opacity) | hero, desktop right | Phones show the hero loop and the headline instead; the console would push the buttons under the dock at 320x568. |
| Systems rail highlight (CSS view() timeline, transform and opacity only) | systems section, left rail at 1024px and up | The rail only exists at desktop width; phones get the plain stack of six panels, no sticky element. |
| Horizontal track pulse along the How it works line (transform) | how it works, three columns from 768px (tablet) up | Phones get the vertical line with a smaller vertical pulse on the steps; the horizontal travelling light only makes sense once the three steps sit in a row. |
## Motion that runs on phones too
Hero loop (L2), entrance reveals (opacity and 10px lift), the small diagram pulses on each system tile. All stop under prefers-reduced-motion; loops show their still.
## Rules kept
Transform and opacity only; no scroll, wheel or touchmove listener; no canvas; no library; header and dock are opaque (no backdrop-filter); the CRM form skin is Jason's.

## Hover-only effects (no phone equivalent needed: touch has no hover)
14 small hover lifts and colour changes: primary and ghost buttons (border + 2px lift), system panels (2px lift), who-we-help tiles, quote cards and plan cards (2px lift + border), rail links (2px shift + bar), footer and nav links (colour), the phone number link (colour). All sit under (hover:hover) or on desktop-only elements and all are transform, opacity or colour only.
