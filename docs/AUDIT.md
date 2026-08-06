# Phase 4 ship gate — audit results

Run 2026-08-06 against the winning build (`index.html` + all pages).

## Audit Health Score: 19/20 (Excellent)

| # | Dimension | Score | Key finding |
|---|---|---|---|
| 1 | Accessibility | 4/4 | All contrast pairs measured pass WCAG AA (4.5:1+, see below); decorative SVGs now `aria-hidden`; no focus-outline suppression anywhere; nav toggle bumped to 44×44px |
| 2 | Performance | 4/4 | No JS framework, no render-blocking fonts beyond system fallback, logo now reserves space via `aspect-ratio` to prevent CLS |
| 3 | Theming | 4/4 | Full CSS-variable token system; dark mode (`prefers-color-scheme`) verified by screenshot, not just code-read - correct contrast and hierarchy in both modes |
| 4 | Responsive Design | 4/4 | Zero horizontal overflow measured on all 7 representative pages at 390px width; verified live on iOS Simulator (real WebKit), not just Chromium emulation |
| 5 | Implementation Integrity | 3/4 | Coherent token/component system throughout; docked one point because six near-identical system pages are generated from a shared template script rather than hand-built, which is a maintainability choice not a design flaw, but worth naming |

## What was actually measured, not just asserted

- **Contrast**: computed real WCAG relative-luminance ratios for 12 text/background pairs used on the site (body text, CTAs, eyebrows, footer, dark mode). All passed AA (lowest was 4.66:1 on the green accent tag).
- **Overflow**: loaded all 7 representative pages in headless Chromium at 390px and compared `scrollWidth` to `clientWidth`. Zero overflow.
- **Dark mode**: screenshotted the homepage under `colorScheme: 'dark'` emulation top and mid-page. Verified visually, not inferred from the CSS.
- **Detector**: `node .claude/skills/impeccable/scripts/detect.mjs` run twice (before and after polish fixes) across every shipped HTML/CSS file. Zero findings both times.
- **Real device**: opened the homepage in the iOS Simulator (iPhone 17 Pro, real WebKit) via `mcp__Claude_Code_iOS_Simulator`, confirmed visual rendering matches the Playwright capture, and confirmed a live tap navigated to `systems/index.html` - so touch interaction genuinely works, not just visual layout.

## Fixes applied during this pass

1. **Real bug**: `.reveal` sections (scroll-in animations) were `opacity: 0` by default in the CSS, meaning any page view with JS disabled, slow, or failed would show permanently blank sections. Fixed by scoping the hidden state under a `.js` class added by an early inline script, so content is visible by default and only animates when JS is confirmed present.
2. Added `aria-hidden="true"` to all decorative inline SVG icons (24 instances across the site) - none of them carry information not already in adjacent text, so they were adding accessibility-tree noise.
3. Added `aspect-ratio: 718/347` to the logo image (its real dimensions) so the browser reserves space before the image loads, preventing layout shift.
4. Bumped the mobile nav toggle from 40×40px to 44×44px to meet the WCAG 2.5.5 (AAA) / best-practice touch target size, not just the 24×24 AA minimum it already passed.

## Fact cross-check (the rule that outranks everything)

Grepped every shipped page for every disputed figure listed in `STRADIGI_SOURCE_OF_TRUTH.md` §11 (years in business, company count, exit amounts, award multipliers, trial length, Kevin Redford's undisclosed staff testimonial). Zero matches - none leaked into the build. Verified every ™ mark is present on every system-name mention across all pages (one meta-description tag was missing the marks, fixed). Verified every homepage/system-page/pricing-page claim traces to a specific line in `references/client-existing/wp-extract/` or `STRADIGI_SOURCE_OF_TRUTH.md`, documented inline as HTML comments at the two spots where a real gap exists (the GoHighLevel form embed, Jason's photo).
