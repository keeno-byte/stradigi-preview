# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Small-business owners and operators in **home services (roofing, remodeling,
landscaping, HVAC), health & wellness (chiropractors, therapists, studios),
trades/contractors, and professional-service firms (law, finance, real
estate, marketing)** — concentrated in **Canonsburg PA, Washington County,
and greater Pittsburgh** `[VERIFIED, stradigi.io/home-new/]`. Typically
1–10 person owner-operated businesses, not technical, not designers. They
are evaluating Stradigi's own site the same way their own customers would
evaluate theirs — the site's credibility *is* the sales pitch for a company
that sells credibility-building.

Buyer is usually the owner themselves, comparing Stradigi against "do
nothing," a cheaper GoHighLevel reseller, or hiring separate vendors for
marketing/bookkeeping/IT.

## Product Purpose

Stradigi is a fractional COO/CFO/CMO-style service for small local
businesses, packaged as productized AI automation plus hands-on mentorship
from founder Jason Tapolci, delivered on top of a white-labeled
GoHighLevel subscription `[INFERRED, STRADIGI_SOURCE_OF_TRUTH.md §3]`. It
exists to let an owner spend less time on admin/marketing/bookkeeping
busywork and more time actually growing the business, with one person
(Jason) accountable for the outcome rather than a stack of disconnected
tools.

## Positioning — EXPLICIT ASSUMPTION, see note below

**"One Mentor. Six Systems. Unlimited Growth."** A single named operator
with a real operating track record personally mentors the client, backed
by six trademarked systems that implement whatever the mentoring
uncovers. The differentiator a GoHighLevel reseller cannot copy is Jason
himself — a real person who has built and exited companies, not a
templated automation stack `[CLIENT-CLAIM, differentiator framing
INFERRED]`.

**Why this is flagged, not just stated:** stradigi.io is live with *two*
entirely different positioning strategies simultaneously — the old
nav-linked site sells "Big Business AI Automation on a Small Business
Budget" (undifferentiated, same claim any GHL reseller makes), while the
newer unlinked `/service/*` and `-new` pages sell "One Mentor. Six
Systems." Which one to commit to is open question #1 in
`docs/STRADIGI_SOURCE_OF_TRUTH.md` §12, unresolved by Jason as of this
build. **Per Keeno's explicit instruction this session, the build commits
to "One Mentor. Six Systems." as the working positioning** — it is the
stronger, newer, more defensible claim — **with this assumption stated
plainly and built to be reversible** if Jason picks the other direction.
Nothing here should be read as Jason having confirmed this.

## Operating Context

- **GoHighLevel** is the CRM, form engine, calendar/scheduling, and
  automation runtime — and the product being resold as the "AI-Automation
  Platform" tier. **Any form or booking widget on the new site must
  preserve GHL routing** or Stradigi silently stops receiving leads
  `[VERIFIED, §6]`.
- **Chargebee** (`stradigi.chargebee.com`) owns billing/subscriptions
  `[VERIFIED, §4]`.
- The current site is **WordPress + Thrive Theme Builder**, being fully
  replaced by this rebuild — not extended `[per CLAUDE.md scope]`.
- The **blog (141 posts) must survive the rebuild**: it is the live
  publishing target for the separate Authority Builder Engine product
  (`~/authority-builder-engine`, out of scope for this repo) `[VERIFIED,
  §7]`.
- Founded 2019-04-11, NAICS 541512, headcount 1–10, Canonsburg PA
  `[VERIFIED, JSON-LD]`.

## Capabilities and Constraints

**The six trademarked systems** (names and ™ must reproduce exactly,
deliverable lists are verbatim from their own `/service/*` pages —
`[VERIFIED §3]`):
Growth Mentorship™ · Smart Automation™ · Authority Builder™ · Business
Engine™ · Financial Clarity System™ · Productivity Powerhouse™.

**Pricing** `[VERIFIED §4]`: AI-Automation Platform in three suites (Core
$97/mo, Plus $297/mo, Pro $397/mo — GoHighLevel's stock tiers, resold);
AI-Voice-Agent and AI-Chat-Agent add-ons at $97/mo each; Done-For-You
services at "Call For Pricing." **The published discount-badge percentages
are arithmetically wrong and must not carry over uncorrected** — flagged
to Keeno separately as live damage, not a rebuild task.

**Hard constraint — never invent a fact.** Every one of these must not
ship until Jason resolves them, and none may be "solved" by picking the
more flattering number:
- Years in business (25 / 26 / 26+ / 30+ — four values across four pages)
- Number of companies founded (five vs. sixteen)
- Exit figures ("$75M across two exits" vs. "$48M" vs. "multiple")
- Award counts ("75+" vs. an itemized ~50 across four programs, all
  quoted at the same suspicious "32x")
- Trial length (30-day vs. 14-day, stated three different ways)
- Setup fee ($250 "at no additional cost" vs. a separate $500 fee)
- Suite names (Core/Plus/Pro on pricing vs. three other name sets
  elsewhere on the site)

These are `[CONFLICT]` in `docs/STRADIGI_SOURCE_OF_TRUTH.md` §11 — the
new site ships with these slots either empty, replaced by a qualitative
statement that needs no number, or omitted entirely, and the gap is
listed as blocked in the final report.

**Do not rebuild:** multi-tenancy, white-labeling, CRM, or GoHighLevel's
functionality — Stradigi already runs and pays for GHL. **Do not touch**
the live stradigi.io, their WordPress install, or their GoHighLevel
account from this repo. **Do not reach into** `~/authority-builder-engine`.

## Brand Commitments

- Legal name **Stradigi, LLC**; domain stradigi.io.
- Address **2400 Ansys Dr, Suite 102, Canonsburg PA**; phone
  **724-209-7020**; hours Mon–Sun 09:00–17:00 `[VERIFIED, footer/JSON-LD]`.
- **Logo exists only as a transparent PNG wordmark** (`references/
  client-existing/assets/Stradigi_logo_PNG_NO_background.png`, 718×347) —
  no SVG anywhere on the client's site. Treat as a locked asset to place,
  not redraw, unless Jason provides vector source.
- CEO/Founder **Jason Tapolci**; Director of Growth **Kevin Redford**
  `[VERIFIED, /about/]`.
- **Voice commits to first-person Jason** throughout the new site — the
  old site's third-person corporate voice ("At Stradigi, we understand…")
  is markedly weaker than the new site's first-person voice ("I built and
  sold five companies…", "I'm not here to sell you software") and the
  positioning commitment above already carries this choice with it
  `[VERIFIED pattern, §8; INFERRED that first-person should be used
  throughout]`.
- No confirmed contact email exists anywhere on the current site
  `[OPEN]` — do not invent one.

## Evidence on Hand

- **Verbatim source copy**: 32 files of real page/post extractions in
  `references/client-existing/wp-extract/` (pulled via WP REST API) — the
  only source for language on the new site, alongside
  `docs/STRADIGI_SOURCE_OF_TRUTH.md` itself.
- **Testimonials** `[VERIFIED as published, i.e. this is what's already
  on their live site]`: eleven text-only testimonials, no photos, named —
  Noah McCracken (Excel Martial Arts), Gina Berardinelli (Quillon
  Closings), Linda Ahrens (Smart Contractors Inc.), Josh Wilkinson
  (Wilkinson Roofing), Dr. Marcus Robinson (Robinson Chiropractic), Dave
  Gratta, Clint Holmes — plus Kevin Redford, who is Stradigi's own staff
  member appearing as a client testimonial with no disclosure
  `[VERIFIED, §10.6 — live damage, exclude Kevin Redford's entry from the
  rebuild]`. Only one has a number ("conversions jumped by 40%"). These
  may be carried onto the new site **verbatim, attributed exactly as
  published** — that is reproducing existing published claims, not
  inventing new ones. Getting *new*, richer case studies (real photos,
  named permission, verified numbers) is `[OPEN]` — a question for Jason,
  not something to fabricate.
- **Uncited persuasion statistics** on the current site (2.5 hrs/day
  saved, 200% ROI, 78%-of-leads-choose-first-responder, etc.) are
  `[CLIENT-CLAIM]`, unsourced, and easily challenged — do not carry these
  onto the new site without a citation; cut rather than repeat.
- **No client logos, no original photography** of the office, team, or
  work exist anywhere on the current site `[VERIFIED §9]` — don't invent
  a photo-driven design that depends on assets that don't exist.

## Product Principles

1. **One real person, not a stack.** Every page should read like it was
   written by Jason, not about a category of software — the positioning
   bet is that a named operator is the differentiator.
2. **A stated number beats an impressive number.** Where the source
   material conflicts with itself, the new site says less rather than
   guesses which version is true.
3. **The six systems are the spine.** Growth Mentorship™ is the entry
   point (2–3 free sessions); the other five are what gets implemented
   once mentoring finds the gap — structure the site so that relationship
   is visible, not just six equal tiles.
4. **Existing claims are carried, not upgraded.** A `[CLIENT-CLAIM]` stays
   exactly as vague or specific as the client already made it. Never
   sharpen "hundreds of clients" into a number, and never resolve a
   `[CONFLICT]` by choosing the bigger figure.
5. **The blog is inherited infrastructure, not a clean slate.** Its
   template and index must accommodate the Authority Builder Engine's
   long-keyword-article and listicle output, locally anchored to
   Canonsburg/Washington County/Pittsburgh.

## Accessibility & Inclusion

No product-specific requirement has been established by the client beyond
ordinary WCAG-baseline expectations for a public marketing site; Phase 4's
`impeccable audit` applies standard a11y checks.
