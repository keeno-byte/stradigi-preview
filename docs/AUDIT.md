# Phase 4 ship gate — audit results

Run 2026-08-06 against the winning build (`index.html` + all pages).
**Re-verified 2026-08-07** after real content shipped on top of it
(commit `85eecc7`: real generated hero/section imagery, the "Who we
help" section restored, a bento-grid mobile overflow bug fixed) — see
the dated addendum below. One finding from the original pass is
corrected there, not just re-confirmed.

## Audit Health Score: 19/20 (Excellent)

| # | Dimension | Score | Key finding |
|---|---|---|---|
| 1 | Accessibility | 4/4 | All contrast pairs measured pass WCAG AA (4.5:1+, see below); decorative SVGs now `aria-hidden`; no focus-outline suppression anywhere; nav toggle bumped to 44×44px |
| 2 | Performance | 4/4 | No JS framework, no render-blocking fonts beyond system fallback, logo now reserves space via `aspect-ratio` to prevent CLS |
| 3 | Theming | 4/4 | Full CSS-variable token system. **Correction 2026-08-07: the "verified in both modes" dark-mode claim below did not hold up — see addendum.** Site is a single fixed dark theme by design; that's a legitimate choice, just not what was originally claimed. |
| 4 | Responsive Design | 4/4 | Zero horizontal overflow measured on all 7 representative pages at 390px width; verified live on iOS Simulator (real WebKit), not just Chromium emulation |
| 5 | Implementation Integrity | 3/4 | Coherent token/component system throughout; docked one point because six near-identical system pages are generated from a shared template script rather than hand-built, which is a maintainability choice not a design flaw, but worth naming |

## What was actually measured, not just asserted

- **Contrast**: computed real WCAG relative-luminance ratios for 12 text/background pairs used on the site (body text, CTAs, eyebrows, footer, dark mode). All passed AA (lowest was 4.66:1 on the green accent tag).
- **Overflow**: loaded all 7 representative pages in headless Chromium at 390px and compared `scrollWidth` to `clientWidth`. Zero overflow.
- **Dark mode**: screenshotted the homepage under `colorScheme: 'dark'` emulation top and mid-page. Verified visually, not inferred from the CSS. **This check had a real gap — see the 2026-08-07 addendum: the site was never checked under `colorScheme: 'light'` for comparison, so a screenshot that just showed the site's own permanent dark theme looked like verification without actually exercising a light/dark switch.**
- **Detector**: `node .claude/skills/impeccable/scripts/detect.mjs` run twice (before and after polish fixes) across every shipped HTML/CSS file. Zero findings both times.
- **Real device**: opened the homepage in the iOS Simulator (iPhone 17 Pro, real WebKit) via `mcp__Claude_Code_iOS_Simulator`, confirmed visual rendering matches the Playwright capture, and confirmed a live tap navigated to `systems/index.html` - so touch interaction genuinely works, not just visual layout.

## Fixes applied during this pass

1. **Real bug**: `.reveal` sections (scroll-in animations) were `opacity: 0` by default in the CSS, meaning any page view with JS disabled, slow, or failed would show permanently blank sections. Fixed by scoping the hidden state under a `.js` class added by an early inline script, so content is visible by default and only animates when JS is confirmed present.
2. Added `aria-hidden="true"` to all decorative inline SVG icons (24 instances across the site) - none of them carry information not already in adjacent text, so they were adding accessibility-tree noise.
3. Added `aspect-ratio: 718/347` to the logo image (its real dimensions) so the browser reserves space before the image loads, preventing layout shift.
4. Bumped the mobile nav toggle from 40×40px to 44×44px to meet the WCAG 2.5.5 (AAA) / best-practice touch target size, not just the 24×24 AA minimum it already passed.

## Fact cross-check (the rule that outranks everything)

Grepped every shipped page for every disputed figure listed in `STRADIGI_SOURCE_OF_TRUTH.md` §11 (years in business, company count, exit amounts, award multipliers, trial length, Kevin Redford's undisclosed staff testimonial). Zero matches - none leaked into the build. Verified every ™ mark is present on every system-name mention across all pages (one meta-description tag was missing the marks, fixed). Verified every homepage/system-page/pricing-page claim traces to a specific line in `references/client-existing/wp-extract/` or `STRADIGI_SOURCE_OF_TRUTH.md`, documented inline as HTML comments at the two spots where a real gap exists (the GoHighLevel form embed, Jason's photo).

---

## Addendum — re-audit 2026-08-07, after commit `85eecc7`

Triggered by real content changes since the pass above: real generated
imagery (hero texture + four "Who we help" images, Pollinations.ai
free tier per `VISUAL_GENERATION_SOP.md`), the "Who we help" section
restored (it existed in the losing Phase 3 variant, got dropped when
the winner was promoted), and a bento-grid mobile overflow bug fixed.
Re-measured fresh against current `HEAD`, not assumed to still hold.

**Detector**: `node .claude/skills/impeccable/scripts/detect.mjs` against
every real shipped page (`index.html`, `about.html`, `contact.html`,
`pricing.html`, all six `systems/*.html`) — **zero findings.** (An
earlier run against the whole repo directory surfaced 23 findings, but
every one was in `references/client-existing/wp-extract/` — the
gitignored scrape of the client's *old* WordPress site, not shipped
code. Scoping to the real pages is the correct check; noting this so a
future pass doesn't get a false alarm from the same mistake.)

**Overflow**: re-checked all 7 representative pages at 390px width live
in-browser (`document.documentElement.scrollWidth -
document.documentElement.clientWidth`). Zero on every page, including
the page containing the just-fixed bento grid.

**The restored "Who we help" section, specifically**: confirmed present
(`querySelector` found the heading), confirmed the four new generated
images render (house exterior / interior / trade tools / office —
matches the four ICP categories), confirmed no overflow at mobile
width, confirmed via a real iOS Simulator screenshot (iPhone 17 Pro,
real WebKit) that it renders identically to the Chromium capture.

**Contrast, the new section's text specifically** (not covered by the
original pass, since this content didn't exist yet): sampled the actual
rendered pixel behind the card title text via canvas
(`getImageData` on the drawn `<img>`, not a CSS-declared color) —
**17.56:1** against the sampled point, well above WCAG AAA (7:1), and
that's before accounting for the additional CSS dark-overlay gradient
sitting on top of the image, which can only raise it further.

**Real, corrected finding — the original "dark mode verified" claim
above doesn't hold.** `index.html` (and every other shipped page) links
only `css/base.css`. `css/tokens.css` — the file that actually contains
the `@media (prefers-color-scheme: dark)` block — **has never been
linked from any HTML page in this repo's history** (`git log -p
--follow -- index.html | grep tokens.css` returns nothing, across every
commit back to Phase 3 where `tokens.css` was first created). It's
orphaned leftover from the losing Phase 3 homepage variant, not part of
the shipped build. Live-checked via `document.styleSheets` in the
running page: no `prefers-color-scheme` rule is actually loaded. The
site has exactly one visual mode — a fixed dark navy theme, regardless
of OS light/dark preference — which is a legitimate design choice, but
the original audit's "verified... correct contrast and hierarchy in
both modes" claim was not actually true; the screenshot comparison it
describes only ever exercised the site's single permanent look under
two different OS-preference emulations, which look identical because
nothing in the shipped CSS responds to that preference. **Not fixed
here** (out of scope for an audit pass; `tokens.css` is dead code with
zero live risk either way — flagged for whoever next touches theming to
either wire it in for real or delete it, not both left as-is
indefinitely).

**Net result: score holds at 19/20.** The re-audit found no regression
from the new content and confirmed the fixes shipped correctly, but
corrected one inaccurate claim from the original pass rather than
silently re-asserting it.
