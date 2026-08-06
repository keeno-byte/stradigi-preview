# Stradigi — Source of Truth

**The fact base for the website rebuild.** Every claim that appears on the new
site must trace to this file or to `references/client-existing/`.

Modelled on `~/twa-thanos/docs/SMALL-BUSINESS-AI-PLAY.md` (the strategy doc for
this same market) and on the ARBA source-of-truth pattern — append as you learn,
never overwrite, and mark every fact with how it was verified.

---

## 0. How to read this file

Each fact carries a tag. **The tag is load-bearing** — it decides whether the
fact may appear on the page.

| Tag | Meaning | May it go on the site? |
|---|---|---|
| `[VERIFIED]` | Read directly off stradigi.io or page source, with a date | Yes |
| `[CLIENT-CLAIM]` | Stradigi says it about themselves; we have not independently confirmed | Yes, but carried as *their* claim, never sharpened |
| `[INFERRED]` | Our reading of the evidence, not stated anywhere | **No** — not without Keeno |
| `[OPEN]` | We do not know; needs Keeno or Jason | **No** — build around it, ask |

**A `[CLIENT-CLAIM]` must never be upgraded into something more specific.** "240+
clients" does not become "over 250 businesses trust us." Copy the claim or drop
it.

---

## 1. The company

- **Name:** Stradigi — `stradigi.io` `[VERIFIED 2026-07-27]`
- **Location:** Canonsburg, Pennsylvania `[VERIFIED 2026-07-27]`
- **CEO:** Jason Tapolci `[VERIFIED 2026-07-27]`
- **Credential:** Inc. 5000 `[CLIENT-CLAIM 2026-07-27]` — the honour is real and
  citable, but confirm the year and the listed entity before printing it
- **Scale claimed:** 240+ clients, 37 industries `[CLIENT-CLAIM 2026-07-27]`
- **Relationship to us:** client of TWA Holdings. We are also building them the
  Authority Builder Engine (`~/authority-builder-engine`) — a *separate* project.

## 2. Positioning, in their own words

> **"Big Business AI Automation on a Small Business Budget."** `[VERIFIED 2026-07-27]`

That line is the spine of the whole site. The rebuild may re-typeset it, give it
room, or build the hierarchy around it — but the promise it makes (enterprise
capability, small-business price) is the thing being sold, and every section
should ladder back to it.

## 3. What they sell — six productized systems

All six are trademarked names and must be reproduced **exactly**, ™ included
`[VERIFIED 2026-07-27]`:

1. **Growth Mentorship™**
2. **Smart Automation™**
3. **Authority Builder™**
4. **Business Engine™**
5. **Financial Clarity System™**
6. **Productivity Powerhouse™**

`[OPEN]` — what each system actually *delivers*, in plain language, is the single
biggest content gap. Six trademarked names with no concrete deliverable list is
the most common failure mode of a productized-service site: it reads as brochure
language and a prospect cannot self-qualify. **Getting a real deliverable list
per system from Jason is the highest-value input to this rebuild.**

## 4. Pricing — what is known

- **Voice AI Assistant:** ~$97/mo, $250–500 setup, 30-day trial `[VERIFIED 2026-07-27]`
- Everything else: `[OPEN]`

`[INFERRED]` — one published price against five unpriced systems suggests
pricing is deliberately held for the sales conversation. That is a legitimate
choice, but it is a decision the rebuild should make on purpose rather than
inherit. Ask Keeno whether to surface price ranges.

## 5. The market they serve

- **Geography:** Western Pennsylvania `[VERIFIED]` — this is the "automating
  Western PA" work in our own notes
- **Target:** small businesses, 37 industries claimed `[CLIENT-CLAIM]`
- **Our own read of this market** lives in `~/twa-thanos/docs/SMALL-BUSINESS-AI-PLAY.md`
  — the leak-finding motion, the after-hours call-capture fix, the $2–3k/mo
  retainer economics. That doc is *our* strategy, not Stradigi's, and **its
  language must not be copied onto their site.** Read it for what small
  businesses in this market actually respond to; write fresh.

## 6. Technology already in place

- **WordPress**, Cloudflare-fronted; `/wp-json/wp/v2/posts` open, returns 200 `[VERIFIED 2026-07-27]`
- **GoHighLevel** — `leadconnector` / `msgsndr` present in page source `[VERIFIED 2026-07-27]`

This matters for the rebuild in two ways. Their forms, calendars and phone
numbers likely route through GoHighLevel, so **any form on the new site must
preserve that routing or the client silently loses leads.** And the blog is a
live WordPress content operation — the Authority Builder Engine publishes into
it — so the new site must keep a blog surface, not drop it.

## 7. Their content engine, which is our other project

Stradigi publishes bylined authority content on a rhythm `[VERIFIED 2026-07-27]`:

- Pattern: `[Top 10 | How] + {keyword} + in {city}, {ST}`
- Cadence: roughly the 1st and 3rd week of each month
- Currently: a Top-10 listicle + 10 mapped social posts in week 1, a ~3,000-word
  keyword article in the second half

The new site's blog templates have to render this shape well — long keyword
articles and listicles, locally anchored. **Design the blog index and article
template around that content, not around a generic "News" section.**

## 8. Voice and tone

`[OPEN]` — to be filled from the crawl. Capture whether they write in first
person ("we") or third, how technical they get, and whether the trademarked
system names carry the voice or fight it.

## 9. Verbatim site copy

`[PENDING CRAWL]` — every headline, subhead, body paragraph and CTA from the live
site, captured exactly, page by page. **This section is the raw material for the
rebuild's copy.**

**This section is a head start, not the authority.** The authority is
`references/client-existing/` — the Phase 1 `wget` mirror plus screenshots, which
is also what Phase 4's fact cross-check runs against, because it captures logo,
colour, type and layout that a text pull cannot.

So: if this section is still empty when you start, that does **not** block you.
Do the Phase 1 snapshot and work from it, and fill this section in from what you
captured. What is *not* allowed is writing page copy from neither source.

## 10. Open questions for Keeno / Jason

Carry these into the build as blockers, not guesses:

1. **What does each of the six systems actually deliver?** (§3 — biggest gap)
2. **Should pricing be surfaced** beyond the Voice AI Assistant, or stay
   conversation-gated? (§4)
3. **Are the 240+ clients / 37 industries / Inc. 5000 figures current**, and what
   year is the Inc. 5000 listing? (§1)
4. **Do the forms have to keep routing through GoHighLevel**, and do we have the
   embed IDs? (§6)
5. **Is there a logo/brand asset package**, or do we work from the site snapshot?
6. **Where does this deploy**, and does it replace the WordPress site or sit
   beside it? Their blog is live and the Authority Builder publishes into it — a
   replacement that drops WordPress breaks that pipeline.
7. **Testimonials and client names** — may we use any by name?

## 11. Sources

- `stradigi.io`, read 2026-07-27 and re-crawled 2026-08-06 (this build)
- `~/.claude/projects/-Users-keenoarrington/memory/project_stradigi.md`
- `~/super-brain/sops/stradigi/README.md`
- 4-minute video brief from Jason, 2026-07-27 (recorded in the memory file above)
- `~/twa-thanos/docs/SMALL-BUSINESS-AI-PLAY.md` — our market strategy, **not
  theirs**; context only, never copy
