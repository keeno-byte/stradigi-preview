# Stradigi — Source of Truth

**The fact base for the website rebuild.** Every claim that appears on the new
site must trace to this file or to `references/client-existing/`.

Built from a full crawl of stradigi.io on **2026-08-06** (29 WordPress pages, 141
blog posts, via the WordPress REST API + raw HTML + Yoast sitemaps) plus the
2026-07-27 client session. Raw per-page extractions are preserved in
`references/client-existing/wp-extract/`.

---

## 0. How to read this file

Each fact carries a tag. **The tag is load-bearing** — it decides whether the
fact may appear on the page.

| Tag | Meaning | May it go on the site? |
|---|---|---|
| `[VERIFIED]` | Read directly off stradigi.io, with a date | Yes |
| `[CLIENT-CLAIM]` | Stradigi says it about themselves; not independently confirmed | Yes, but carried as *their* claim, never sharpened |
| `[CONFLICT]` | The site states this **more than one way**. Must be resolved by Jason | **No** — not until resolved |
| `[INFERRED]` | Our reading of the evidence, not stated anywhere | **No** — not without Keeno |
| `[OPEN]` | We do not know; needs Keeno or Jason | **No** — build around it, ask |

**A `[CLIENT-CLAIM]` must never be upgraded into something more specific.** And
a `[CONFLICT]` must never be silently resolved by picking the more impressive
number — that is the single easiest way to publish a lie on a real person's
behalf.

---

## 1. The company

| Fact | Value | Tag |
|---|---|---|
| Legal name | **Stradigi, LLC** | `[VERIFIED]` JSON-LD |
| Domain | stradigi.io | `[VERIFIED]` |
| Address | **2400 Ansys Dr, Suite 102, Canonsburg PA** | `[VERIFIED]` footer |
| Phone | **724-209-7020** | `[VERIFIED]` footer |
| Hours | Mon–Sun, 09:00–17:00 (all seven days) | `[VERIFIED]` JSON-LD |
| Founded | **2019-04-11** | `[VERIFIED]` JSON-LD |
| NAICS | 541512 — Computer Systems Design Services | `[VERIFIED]` JSON-LD |
| Headcount | 1–10 | `[VERIFIED]` JSON-LD |
| Email | **not stated anywhere on the site** | `[OPEN]` |
| CEO / Founder | **Jason Tapolci** | `[VERIFIED]` |
| Director of Growth | **Kevin Redford** | `[VERIFIED]` /about/ |

Socials, `[VERIFIED]` — note the footer icons and the JSON-LD `sameAs` disagree:
footer has Facebook / Twitter / LinkedIn / YouTube; JSON-LD adds Instagram and
Mastodon and uses x.com. Confirm which are current before rebuilding the footer.

---

## 2. THE CENTRAL FINDING — two websites are live at once

**Read this before writing a single line of copy.**

stradigi.io is **mid-migration between two entirely different positioning
strategies**, and both are live simultaneously `[VERIFIED 2026-08-06]`:

**The old site (2025)** — what the navigation still points at:
> **"Big Business AI Automation on a Small Business Budget."**

Product-and-price positioning. AI automation, no technical skill needed, no
contracts. `[INFERRED]` — this is undifferentiated; it is the same claim every
GoHighLevel reseller makes.

**The new site (2026)** — live at `/service/*` and the `-new` pages:
> **"One Mentor. Six Systems. Unlimited Growth."**
>
> *"Most consultants talk theory. Most agencies push tech. Stradigi is different
> because I start with your personal goals and ambitions."*

Operator positioning. One named mentor with a real track record, six systems to
implement what the mentoring uncovers, entry via 2–3 free sessions.

**Some URLs already redirect to the new site while the nav still sells the old
one** `[VERIFIED]`: `/services/` → `/services-new/`, `/contact/` →
`/contact-us-new/`, `/results/` → `/about/`.

So a visitor who clicks "Services" in the footer lands in a different brand, with
a different value proposition, different service names, a different narrative
voice, and a placeholder phone number.

**`[INFERRED]` — the new positioning is the stronger one and the rebuild should
commit to it.** The defensible asset is a named operator with Inc. 500 receipts
who will personally mentor a roofer in Washington County. "AI automation for
small businesses" is replicable by anyone with a GHL agency account. **But this
is Jason's call to confirm, not ours to assume** — it is open question #1.

---

## 3. The six systems — with real deliverables

All six are trademarked and must be reproduced **exactly**, ™ included
`[VERIFIED 2026-08-06 from /service/*]`. The deliverable lists below are verbatim
from their own pages — this closes what was previously the largest content gap.

**The Stradigi Success System™** — the umbrella name for the six systems as a
set. `[VERIFIED 2026-12-13 from the client's own site: an H2 on the services
page, captured at references/client-existing/wp-extract/page_3343.txt:137,
followed by "Six Systems That Simplify and Scale Your Business"]`. Usable as the
collective heading; the six individual names above stay exact.

**Growth Mentorship™** — *Real-world guidance and accountability to grow strategically.*
Two to three free mentoring sessions · full business health assessment ·
personalized growth roadmap · ongoing mentorship and accountability sessions
(optional continuation) · access to Stradigi's systems and automation tools.

**Smart Automation™** — *Save time and grow faster with AI-powered automation.*
Chat & voice automation · social media automation · appointment scheduling with
auto reminders · lead follow-up sequences · reputation automation (review
requests + response management) · CRM integration.

**Authority Builder™** — *Be the business everyone finds and trusts online.*
Local SEO optimization (keyword research, on-page, Google Business Profile) ·
review & reputation management · content marketing (blog + social aligned to
target keywords) · online listings & citations (NAP consistency) · monthly
performance analytics.

**Business Engine™** — *Your all-in-one automation and CRM system.*
CRM & pipeline management · automated sales workflows · marketing integration ·
customer communication hub (texts, calls, emails, chat in one place) · analytics
& reporting.

**Financial Clarity System™** — *Know your numbers. Grow your business.*
QuickBooks Online management (setup, cleanup, maintenance) · Ramp credit card
integration · monthly book closing & reconciliation · income statement, balance
sheet, cash flow · accounts payable management · quarterly reviews & annual
projections · budgeting & ratio tracking.

**Productivity Powerhouse™** — *Simplify your tech. Maximize your time.*
Google Workspace & Office365 management · GoDaddy domain management · WordPress
CMS management (updates, backups, plugins) · email & calendar integration · tech
support & troubleshooting.

`[INFERRED]` — stripped of branding, these are four revenue lines: a
white-labelled GoHighLevel subscription, AI voice/chat agents, done-for-you
services (mentoring, marketing, bookkeeping, IT), and 1:1 mentorship from Jason
sold as the entry point. **The honest description is a fractional
COO/CFO/CMO service for local trades and professional-service firms, with a
GoHighLevel subscription attached. The AI is the packaging, not the product.**

---

## 4. Pricing — what is published

`[VERIFIED 2026-08-06 /pricing/]` — billing runs through **Chargebee**
(`stradigi.chargebee.com`).

**AI-Automation Platform** (these are GoHighLevel's stock features, resold):
| Suite | Was | Now | Badge |
|---|---|---|---|
| **Core** — CRM, contact management, unified messaging, calendar, appointment scheduling, task management, reports | $197 | **$97/mo** | "50% Discount" |
| **Plus** — Core + marketing, social media manager, email campaigns, reputation manager, ads manager, AI content, brand boards, automation, workflows, triggers | $394 | **$297/mo** | "33% Discount" |
| **Pro** — Plus + sites, funnels, websites, stores | $528 | **$397/mo** | "33% Discount" |

**AI-Agents:** AI-Voice Agent $197 → **$97/mo**; AI-Chat Agent $197 → **$97/mo**.
Both "Usage Rates May Apply."

**Done For You services:** "Call For Pricing" — business mentoring, marketing
services, bookkeeping, office productivity, IT & web management.

⚠️ `[CONFLICT]` — **the discount badges are arithmetically wrong.** $394→$297 is
24.6%, not 33%. $528→$397 is 24.8%, not 33%. Do not carry these badges across
without Jason correcting them; a wrong discount claim is a consumer-protection
problem, not a typo.

⚠️ `[CONFLICT]` — **trial length is stated three ways**: 30-day (homepage FAQ),
14-day (pricing page), "14-Day Trial" (voice page).

⚠️ `[CONFLICT]` — **setup fee is self-contradicting in one sentence**: *"We offer
a $250 setup fee to configure your … at no additional cost."* A separate $500
full-service fee is also mentioned.

⚠️ `[CONFLICT]` — **suite names don't match across pages.** Pricing sells
Core/Plus/Pro. The homepage FAQ names "Momentum Suite, AI Power Suite, AI Growth
Suite." The SEO page names "Get Found Online Suite" and "Get Found Online +
Momentum Suite." Only Core/Plus/Pro actually exist on the pricing page.

---

## 5. Who they serve

**The clearest ICP statement on the entire site** `[VERIFIED]` — and it appears
only on `/home-new/`, an unlinked draft page:

> - Home service companies (roofing, remodeling, landscaping, HVAC)
> - Health & wellness professionals (chiropractors, therapists, studios)
> - Trades and contractors
> - Professional service firms (law, finance, real estate, marketing)

**Geography** `[VERIFIED]`: Canonsburg PA, Washington County, Pittsburgh. Every
blog post since April 2025 is keyword-targeted to "Canonsburg, PA."

**A visitor to the live site today sees none of this.** There is no vertical or
geographic qualification anywhere above the fold. `[INFERRED]` — surfacing the
ICP is one of the highest-leverage changes available.

Our own read of this market is in `~/twa-thanos/docs/SMALL-BUSINESS-AI-PLAY.md`.
That doc is **our** strategy, not Stradigi's — read it for context, never copy
its language onto their site.

---

## 6. Technology in place — do not rebuild this

`[VERIFIED 2026-08-06 from page source and headers]`

WordPress 7.0.2 · **Thrive Theme Builder** + Thrive Architect + Thrive Ovation
(testimonials) + Thrive Ultimatum · Smart Slider 3 · **GoHighLevel**
(`ghl-wizard` plugin, forms via `link.msgsndr.com/js/form_embed.js`) ·
**Chargebee** (billing) · Yoast SEO + Yoast Local SEO · Google Site Kit ·
LiteSpeed Cache · Cloudflare.

**This confirms the standing constraint.** GoHighLevel is the CRM, the forms, the
calendars, the automation engine, **and the product being resold**. Chargebee
owns subscriptions. The rebuild is a marketing-site problem on top of an existing
GHL tenancy — **do not rebuild CRM, forms, or multi-tenancy.**

⚠️ **Any form on the new site must preserve GHL routing** or Stradigi silently
stops receiving leads.

---

## 7. The blog — 141 posts, and a liability

`[VERIFIED]` 141 posts across 16 categories. Since April 2025 it has run a strict
biweekly alternating template — *"How [X] Transforms Small Businesses in
Canonsburg, PA"* and *"Top 10 Ways [X] … in Canonsburg, PA"* — cycling through
eight keyword variants. Most recent: 2026-08-03.

`[INFERRED]` — this is a helpful-content-policy liability, it buries the two
genuinely useful posts, and it contradicts what Authority Builder™ promises
clients. Recommendation: keep the posts with real traffic or substance,
consolidate or noindex the rest. **Jason's decision, not ours.**

Two posts that are *not* template filler and may hold reusable client material:
`/client-spotlight-smart-contractors/` and `/faith-field-feast/`.

**The blog must survive the rebuild** — it is where the Authority Builder Engine
(`~/authority-builder-engine`) publishes. Design the index and article template
for long keyword articles and listicles, locally anchored.

---

## 8. Voice and tone

`[VERIFIED]` — **inconsistent, and this is itself a finding.**

- **Old site:** corporate third-person plural ("At Stradigi, we understand…"),
  with a compulsive transitional-adverb tic — *Consequently, Therefore, Moreover,
  As a result, Even better* — often twice per paragraph. Reads as AI-generated
  SEO copy passed through a readability filter, because it is.
- **New site:** first-person singular Jason ("I built and sold five companies…",
  "I'm not here to sell you software"). Direct, confident, earned. Markedly
  better. Best line on the site: *"You started your business for freedom not to
  become your own employee."*
- Some pages switch person mid-page.

`[INFERRED]` — the rebuild should commit to first-person Jason throughout.

---

## 9. Verbatim copy

Full per-page extractions are in **`references/client-existing/wp-extract/`** —
32 files including every page body (`page_*.txt`), raw homepage and pricing HTML,
the WordPress page and post JSON, and the sitemap.

**That directory is the raw material for the rebuild's language, and what Phase
4's fact cross-check runs against.** Still do the Phase 1 `wget` + screenshot
capture: this extraction has the words but not the logo, colour, type or layout.

**Brand assets observed** `[VERIFIED]`: logo is
`Stradigi_logo_PNG_NO_background.png` — a transparent PNG wordmark, **no SVG
exists anywhere on the site**. No original photography of clients, office, or
work. No client logos.

**Colour** `[VERIFIED]`: theme primary `#0468BF`; heavily used `#005CB9`,
`#2F8AE7`, `#029009` (green, ~99 uses), `#05053D`; plus `#3569b4`, `#0177b5`,
`#29ace0`, `#03a9f4`, `#42b3ea`, `#ec162c`, `#E9BF25`. `[INFERRED]` — six-plus
distinct blues, accumulated ad hoc through Thrive's per-element colour picker.
There is no disciplined palette to preserve.

**Type** `[VERIFIED]`: **seven** Google font families load on one page — Manrope
(dominant), Poppins, Literata, Muli, Inter, Roboto, Libre Franklin, Karla.
Homepage ships ~563KB of HTML; pricing ~646KB.

---

## 10. LIVE DAMAGE — tell Jason now, independent of the rebuild

These are hurting Stradigi **today**. They are not redesign items and should not
wait for one. **Surface these to Keeno immediately.**

1. **A Thrive Themes demo placeholder answer is live on the homepage FAQ.** The
   question is *"How can small business AI Voice Assistant benefit my small
   business?"* The answer reads: *"It comes with the Thrive Architect plugin for
   WordPress. You can get it here"* — **with a link to a competitor's product
   page.** On the homepage of a company that sells other businesses their web
   presence. Highest-severity item found.
2. **Twelve `-new` draft pages are published and indexed by Google**, containing:
   a sentence truncated mid-word (*"gives you reliable man"*), a duplicated
   "Built by an Entrepreneur" section with **contradictory numbers in adjacent
   paragraphs** (30+ years vs 26 years), raw broken HTML rendering as visible
   text on five pages, the Business Engine™ page showing Authority Builder™'s
   feature list, the Meet & Learn page showing Productivity Powerhouse™'s
   benefits, and an **internal production note published as body copy**
   (*"Each service below includes a 1-paragraph overview, icon suggestion, CTA
   link, and SEO target phrase"*).
3. **A placeholder phone number, `+1 552 103 123`, is live** on `/contact-us-new/`
   — which is where `/contact/` now redirects. The real number is 724-209-7020.
4. **Four broken links, two on the conversion path:** nav "Contact" → `#`;
   footer "AI Assessment" → malformed `http:// https://…` href pointing at a
   404; footer "Voice Assistant" → same malformed pattern; footer "About" →
   `/results/`. Homepage links to `/ai-automation-assessment/` — 404.
5. **`/contact-us-new/` has no form, no email, no real phone, no map, no hours.**
   The entire page is a heading, one sentence, and three lines.
6. **Kevin Redford — Stradigi's own Director of Growth — appears as a client
   testimonial** on `/business-engine/` with no disclosure.
7. **`/apprentice-registration-page/` is published, indexed, and completely empty.**

---

## 11. Claims that must be verified with Jason before reuse

Every one of these is specific enough to be checked by a prospect, and several
contradict each other on the live site. **None may appear on the new site until
Jason confirms a single version.**

| Claim | Status |
|---|---|
| Years in business: **25** (home stat) / **26** (about) / **26+** / **30+** (home-new) | `[CONFLICT]` |
| Companies: **five** (mentorship page) vs **16** (meet-and-learn) | `[CONFLICT]` |
| Exits: *"two major exits totaling over $75 million"* vs *"scaling revenue to $48M"* vs *"multiple"* | `[CONFLICT]` |
| Awards: *"75+ Entrepreneurial Awards"* vs an itemized list of ~50 + four programs | `[CONFLICT]` |
| *"Inc. 500/5000 Fastest Growing Companies – 32x over 5 companies"* — plus three other award programs quoted at the **identical** 32x | `[CLIENT-CLAIM]`, suspicious repetition |
| **240+ Happy Clients** — asserted, zero named clients anywhere on the site | `[CLIENT-CLAIM]` |
| **37 Industries Served** — oddly precise, no evidence | `[CLIENT-CLAIM]` |
| Founder of **VoIP Innovations**, exit after scaling to **$48M** | `[CLIENT-CLAIM]`, checkable |
| Exited **InspIRA Financial Services** | `[CLIENT-CLAIM]`, checkable |
| **30-Day Refund Guarantee** | `[VERIFIED]` on site; confirm still offered |

**Uncited statistics used as primary persuasion** — all `[CLIENT-CLAIM]`, none
sourced, and each trivially challenged in a sales call: *2.5 hours saved per day
/ 600 hours a year*; *200% ROI within the first year*; *operational costs reduced
up to 30%*; *errors cut up to 90%*; *78% of leads choose the business that
responds first*; *only 7% of companies reply within 5 minutes*; *AI voice
assistant works for $0.55 per hour* — which also contradicts the $97/mo price on
the same page.

**Rule for the rebuild: cite it or cut it.** Do not carry an uncited statistic
onto a page we build.

**Testimonials** `[VERIFIED]` — eleven exist, all text-only, no photos, no logos,
no links, one number (*"conversions jumped by 40%"*). Named: Noah McCracken
(Excel Martial Arts), Gina Berardinelli (Quillon Closings), Linda Ahrens (Smart
Contractors Inc.), Josh Wilkinson (Wilkinson Roofing), Dr. Marcus Robinson
(Robinson Chiropractic), Dave Gratta, Clint Holmes, plus Kevin Redford (staff).
`[OPEN]` — may we use any of these by name, with photo, as a real case study?

---

## 12. Open questions for Keeno / Jason

1. **Commit to "One Mentor. Six Systems." and retire the AI Automation site?**
   (§2 — the biggest single decision; everything else follows from it)
2. **Resolve every conflicting number in §11** — one session fixes the whole
   credibility problem. For a business whose differentiation is *"trust me, I've
   done this,"* an inconsistent biography is the most damaging possible error.
3. **Should DFY pricing be surfaced** at all, even as a starting-at range? The
   highest-value services are all "Call For Pricing." (§4)
4. **Do we have the GoHighLevel form embed IDs**, and which forms/calendars must
   the new site preserve? (§6 — get this wrong and leads vanish silently)
5. **Case studies** — may we contact Excel Martial Arts, Quillon Closings, Smart
   Contractors, Wilkinson Roofing for names, photos and numbers? (§11)
6. **Who delivers the work?** A 1–10 person firm selling six service lines needs
   to answer this or the buyer assumes it is one overextended person.
7. **Does this replace the WordPress site or sit beside it?** The blog is a live
   pipeline the Authority Builder publishes into. (§7)
8. **Is there a logo in vector form**, or do we rebuild the wordmark from the PNG?
9. **What is the real contact email?** None exists on the site.

---

## 13. Sources

- **stradigi.io**, full crawl 2026-08-06 — 29 pages + 141 post index, via
  WordPress REST API, raw HTML, and Yoast sitemaps. Raw output preserved in
  `references/client-existing/wp-extract/`.
- `~/.claude/projects/-Users-keenoarrington/memory/project_stradigi.md`
- `~/super-brain/sops/stradigi/README.md`
- 4-minute video brief from Jason, 2026-07-27
- `~/twa-thanos/docs/SMALL-BUSINESS-AI-PLAY.md` — our market strategy, **not
  theirs**; context only, never copy
