# Stradigi Website — rebuild

This repo is **one thing**: the marketing website for **Stradigi** (stradigi.io),
a client of TWA Holdings. Canonsburg, PA. CEO **Jason Tapolci**.

Stradigi is a **client, not a portfolio company.** Everything on the page is a
claim about a real business with real customers, and a wrong claim is their
liability before it is ours.

---

## Read these first, every session, in this order

1. `~/super-brain/sops/superbrain/superbrain-keeno-language-sop.md` — voice-input
   decoder, name spellings, two-list reporting contract, NEVER-LIE-001.
2. `~/super-brain/sops/superbrain/superbrain-pronunciation-sop.md` — output-side
   companion: Stradigi = "strategy", 2ndPrime = "second prime", TWA = "The Washed
   Athlete" in full, Papa Twé is NOT a company.
3. `~/super-brain/sops/superbrain/superbrain-cost-efficiency-sop.md` — grep before
   Read, delegate verbose/exploratory work to a subagent, scope the session.
4. **`docs/STRADIGI_SOURCE_OF_TRUTH.md`** — the fact base for this build. See the
   rule below; it is the most important file in this repo.

**When something isn't working, iterate and pivot — don't stonewall** (MANDATORY, STONEWALL-001): an approach that isn't converging means CHANGE the approach, not repeat it. Never make Keeno prompt you to check a stuck op, retry, or wait again — that puts him *in* the loop. Budget each attempt (~2-3 min / 2 tries), background long ops and do other useful work, name the wall and route around it, pivot the *mechanism* (the most-different viable path), and surface to Keeno only at a real fork — with options + a recommendation, not "still not working." Keep him ON the loop, not in it. → `~/super-brain/sops/superbrain/superbrain-unblock-iterate-sop.md`

**Load on demand:** before presenting any one-shot or major frontend build for
review, `~/super-brain/sops/superbrain/superbrain-one-shot-frontend-punchlist-sop.md`
— scroll/click-through/video/first-load/accessibility/bandwidth checklist, run
against the rendered site with parallel subagents, loop until two rounds come
back clean.

**Load on demand:** when asked what happened to a client/user on their
journey ("did they get the email," "walk me through what he saw," the review
after any end-to-end test), `~/super-brain/sops/superbrain/superbrain-user-journey-forensics-sop.md`
— the "Replit SOP" (2026-08-22): read-only forensic reconstruction from Replit
logs + Stripe + DB + email logs + browser artifacts, full ledger in ET and UTC,
BEFORE any fix.

## The one rule that outranks everything else here

> **Never invent a fact about Stradigi.**

Every headline, statistic, service name, price, credential, testimonial, client
count, industry count, phone number and address on the rebuilt site must trace to
either `docs/STRADIGI_SOURCE_OF_TRUTH.md` or `references/client-existing/`.

If a page needs a fact that is not in either place, **that is a BLOCKED question
for Keeno**, not a gap to fill with plausible marketing language. Write the
question down and keep building around it. Inventing "500+ happy clients" for a
real company is the single worst outcome this project can produce — it is the
client's legal exposure, published under their name.

The same applies in reverse: their existing site's claims are **source material,
not verified truth.** Carry them across as *their* claims, flagged where the
source-of-truth marks them unverified. Do not upgrade a vague claim into a
specific one.

---

## What this build is

A replacement marketing site. Stradigi sells productized AI automation to small
businesses — six trademarked systems, positioned as *"Big Business AI Automation
on a Small Business Budget."* The current site runs **WordPress + GoHighLevel**
(`leadconnector` / `msgsndr` present in source).

**Scope boundaries — do NOT cross these:**

- **Do not touch `~/authority-builder-engine`.** That is the separate product
  build for this same client (the content engine, port 4310). Different repo,
  different scope, different session. A change here must never reach into it.
- **Do not rebuild multi-tenancy or white-labeling.** Stradigi already runs
  GoHighLevel and pays for it. This is a marketing site, not a platform.
- **Do not publish to their live site.** Nothing in this repo deploys to
  stradigi.io without Keeno explicitly saying so. Build local, show, wait.
- **Do not contact the client.** No emails, no forms, no GoHighLevel writes.

---

## How to build it

**Trigger phrase:** *"Use our normal SOP for website generation"* → run
`~/sops/website-design-sop/CREATE_WEBSITE_SOP.md` **in order, every phase.**
Tool reference: `~/sops/website-design-sop/TOOLCHAIN.md`.

Short version of the phases, so nothing gets skipped:

- **Phase 0** — scaffold + `references/` (already done; `references/` is gitignored).
- **Phase 1** — pull 1–3 Awwwards targets into `references/award-winning/`
  (full-page screenshots, desktop + mobile). Snapshot the client's current site
  into `references/client-existing/`. That snapshot is the "stale file" — the
  ground truth for logo, colour, type, phone, hours, services and real copy.
- **Phase 2** — `/impeccable init` → `PRODUCT.md` from the client snapshot's real
  brand truth. Then the Taste Skill **Design Read**: one-liner + three dials
  (VARIANCE / MOTION / DENSITY), anchored to the Awwwards target.
  This is a **marketing site → Taste Skill leads.**
- **Phase 3** — build a few full variants, **mobile viewport first**, structured
  off the award target, populated with the client's real content. Then iterate the
  winner with `/impeccable critique`.
- **Phase 4 — the ship gate, never skipped** — `/impeccable audit` →
  `/impeccable polish` → detector clean → **every claim cross-checked against
  `references/client-existing/`** → verify the small viewport on a real iPhone →
  commit and push.

**The design SOP is mandatory on every surface**, not just the landing page —
named incident ADMIN-UI-SLOP-001. The auto-hook is a lint, not the gate. Every
new view, modal, badge or pattern triggers an explicit `audit` + `polish` +
detector run, plus a Taste critique because this is marketing.

---

## Repo hygiene

- **Commit and push at the end of every session that touched code.** No dangling
  working trees. Never `git add -A` — stage explicit paths. The commit message
  says the *why*, not the *what*.
- `references/` is **gitignored** — it holds scraped third-party sites and
  screenshots. Never commit it.
- **If you scaffold with `create-next-app`, exclude its `CLAUDE.md`.** The
  `--agents-md` flag ships a stub that silently overwrites this file on
  scaffold-merge. Known incident; check this file survived before committing.
- No remote is configured yet. Ask Keeno before creating one — pushing a client's
  site to a GitHub repo is his call, not a default.

## Reporting

Two lists, per `keeno-language §4`: **Done + evidence** / **Not done + reason.**
Never say "verified", "working" or "done" about a surface you have not actually
loaded and looked at — NEVER-LIE-001. Local green is not prod green, and a
screenshot of the desktop viewport is not a verified mobile layout.
