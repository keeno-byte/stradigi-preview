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

Note on the source-of-truth file: §9 holds verbatim copy pulled from their live
site. Use it as the raw material for the rebuild's language. You should STILL do
the Phase 1 wget + screenshot snapshot yourself — the text pull can't capture
logo, colour, type or layout, and Phase 4's fact cross-check runs against
references/client-existing/, not against §9.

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
