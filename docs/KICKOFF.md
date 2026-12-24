# Kickoff — paste this into a fresh Claude Code window

Open the new window with `cd ~/stradigi-website` as the working directory, then
paste the block below.

This file exists so the prompt survives a mangled copy-paste: if anything is
garbled, the new session can just read `docs/KICKOFF.md` and carry on.

---

```
Build the new Stradigi website. Work autonomously — I'm handing you a fully
prepared repo and I don't want to be in the loop for the routine parts.

Start by reading, in this order:
  1. CLAUDE.md in this repo — it wires the mandatory SOPs and states the scope
     boundaries. Follow it exactly.
  2. docs/STRADIGI_SOURCE_OF_TRUTH.md — the fact base. Read the tag legend in §0
     first; the tags decide what may go on the page.
  3. ~/sops/website-design-sop/CREATE_WEBSITE_SOP.md — the build procedure.

Then: "Use our normal SOP for website generation." Run all four phases in order.
Do not skip Phase 4 — audit, polish, detector, fact cross-check, real-device
mobile check. This is a marketing site, so the Taste Skill leads the Design Read.

THE RULE THAT OUTRANKS EVERYTHING: never invent a fact about Stradigi. They are
a real client with real customers. Every headline, number, price, service name,
credential and testimonial traces to the source-of-truth file or to
references/client-existing/. A fact tagged INFERRED or OPEN does not ship. If a
section needs something you don't have, that's a question for me — write it into
§10 of the source-of-truth file and build around the gap. Do not fill it with
plausible marketing language.

Work autonomously on all of this without checking in:
  - Phase 1 site snapshot + Awwwards reference capture
  - PRODUCT.md, DESIGN.md, the Design Read and dials
  - Building multiple full variants, mobile viewport first
  - Iterating, critiquing, auditing, polishing
  - Committing locally as you go (explicit paths, never `git add -A`)

Stop and ask me only for:
  - Anything in §10 "Open questions" that actually blocks a page from being built
  - Creating a GitHub remote (don't — that's my call)
  - Anything that would touch the live stradigi.io, their WordPress, or their
    GoHighLevel account
  - Anything reaching into ~/authority-builder-engine

READ §2 FIRST — it reorders the whole project. Their site is mid-migration
between two different positioning strategies and BOTH are live: the nav sells
"Big Business AI Automation on a Small Business Budget", while /service/* and
twelve -new pages sell "One Mentor. Six Systems." Some URLs already redirect to
the new site while the nav still points at the old one. Which one we commit to
is open question #1 and every other decision follows from it. Don't split the
difference and don't pick silently — if I haven't answered it yet, build the
variants on the "One Mentor" positioning (it's the stronger and newer one), say
clearly that you assumed it, and make the assumption easy to reverse.

§11 lists their credibility numbers, which contradict each other four different
ways — years in business, number of companies, exit figures, award counts.
Everything there is tagged CONFLICT and is BLOCKED from the new site until Jason
picks one version. Do not resolve a CONFLICT by choosing the more impressive
number. Leave the slot empty and flag it.

§10 is not a rebuild task — it's seven things damaging their site right now,
including a Thrive Themes demo placeholder still answering a homepage FAQ and
linking prospects to a competitor. I'm handling that separately with Keeno. Don't
touch their live site; just don't carry any of it into the new build.

Note on the source-of-truth file: §9 points at references/client-existing/
wp-extract/ — 32 files of verbatim copy already pulled from their WordPress API,
including every page body. That's your raw material for language. You should
STILL do the Phase 1 wget + screenshot snapshot yourself — the text pull can't
capture logo, colour, type or layout, and Phase 4's fact cross-check runs against
references/client-existing/.

On design: don't preserve their current visual system. There isn't one to
preserve — the audit found seven Google font families and six-plus distinct blues
accumulated ad hoc through three years of Thrive point-and-click edits, on a
563KB homepage. Their logo exists only as a transparent PNG wordmark; there is no
SVG anywhere. Treat the existing look as evidence and anti-reference, keep the
product truth, and build a real system: one blue, one accent, two fonts.

When you've got a winning variant through the ship gate, show me: the mobile and
desktop screenshots, what you changed from their current site and why, and the
list of open questions that are still blocking. Two lists — done with evidence,
not done with reasons.

Go.
```

---

## What was already done in the brain window, so you don't repeat it

- Repo scaffolded, `git init` run, first commit landed. **No remote** — deliberate.
- `CLAUDE.md` written and wired to the mandatory SOPs.
- `docs/STRADIGI_SOURCE_OF_TRUTH.md` built with everything already verified about
  Stradigi from the 2026-07-27 session plus a fresh crawl of stradigi.io.
- `references/` created and gitignored.
- Every SOP path referenced was checked to exist; both `impeccable` and
  `design-taste-frontend` confirmed installed in `~/.claude/skills/`.

## What is deliberately left for the build window

- The Phase 1 `wget` mirror and screenshots — visual ground truth, which a text
  crawl cannot capture.
- The Awwwards target selection. Pick for *their* audience: small-business owners
  in Western PA buying automation, not designers.
- `PRODUCT.md` and `DESIGN.md` — Impeccable writes these from the real snapshot.
