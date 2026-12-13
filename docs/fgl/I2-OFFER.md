# I2 Offer inventory: index.html as it stands today (verbatim, page order)

Written 2026-12-12 (FGL Round 0.5), read-only. `™` is shown exactly as the markup renders it (`&trade;` or the literal character). Source of truth = `docs/STRADIGI_SOURCE_OF_TRUTH.md` (SoT). Format: line | kind | text | link | flag.

## Trademark deviations vs SoT section 3 ("reproduced exactly, ™ included")

| Where | Exact string today | Deviation |
|---|---|---|
| index.html:357 (hero beat 2, h2) | `Growth Mentorship. Smart Automation. Authority Builder.` | Three system names with no ™ |
| index.html:358 (hero beat 2, body) | `Business Engine, Financial Clarity, and Productivity Powerhouse complete the set` | Three names with no ™, and `Financial Clarity` is the short form of `Financial Clarity System™` |
| index.html:353 and :503 | `The Stradigi Success System™` | Not a deviation in markup, but the umbrella name is absent from the SoT (grep for "success system" finds nothing in `docs/`). It appears in the client's own snapshot, `references/client-existing/wp-extract/page_3343.txt:137` (`[H2] The Stradigi Success System™`). Needs a SoT entry before it is carried as verified |

All other system-name occurrences carry ™ exactly: hero tags 360-362, crane list 489-494, bento 503-532, footer 662-667.

## Other fact flags (SoT)

- index.html:606 (Plus) lists "marketing, social media manager, email campaigns, reputation manager, automation" and drops "ads manager, AI content, brand boards, workflows, triggers" that SoT section 4 lists. A shortened list, not a wrong one; flag for the fact gate.
- index.html:600-610 prices ($197/$97, $394/$297, $528/$397) match SoT section 4. The page shows no discount badge (good, the SoT badges are CONFLICT).
- index.html:595 "No long-term contracts. Adjust or cancel anytime." and 455 "No pressure, no long-term contracts": traced to `references/client-existing` (live_pricing.html), not recorded in the SoT.
- index.html:569, 579, 584 testimonials: text found in `references/client-existing/wp-extract/page_3343.txt`. SoT section 11: using testimonials by name is `[OPEN]` (plan S9).
- index.html:684 "Mon–Sun, 9am–5pm" matches SoT `[VERIFIED]`; 682 address and 683 phone match.
- index.html:550 operator paragraph "built, scaled, and sold companies": no number on the page, so none from the CONFLICT list.

## Inventory, page order

| Line | Kind | Verbatim | Link / target |
|---|---|---|---|
| 7 | title | Stradigi — One Standard. Six Systems. Unlimited Growth. | |
| 8 | meta description | Stradigi helps small business owners in Canonsburg, Washington County, and Pittsburgh simplify, automate, and grow with confidence. Real mentorship, real systems. | |
| 304 | veil line | Work on your business. Not in your business. | |
| 313-318 | nav | Home / Systems / Pricing / About / Blog / Contact | index.html / systems/index.html / pricing.html / about.html / blog/index.html / contact.html |
| 320 | CTA | Book a free session | contact.html |
| 326-331 | mobile menu | Home / Systems / Pricing / About / Blog / Contact | same six |
| 332 | CTA | Book a free session | contact.html |
| 337 | section label | Stradigi: One Standard, Six Systems, Unlimited Growth | |
| 351 | kicker | One standard | |
| 352 | h2 | One standard, not a stack of software. | |
| 353 | body | The Stradigi Success System™ connects growth mentorship, automation, and four more real systems, so nothing falls through the cracks. | |
| 355-356 | kicker | Six systems | |
| 357 | h2 | Growth Mentorship. Smart Automation. Authority Builder. | DEVIATION (no ™) |
| 358 | body | Business Engine, Financial Clarity, and Productivity Powerhouse complete the set, each one a real, trademarked system, not a feature list. | DEVIATION (no ™, short name) |
| 360-362 | tags | Growth Mentorship™ / Smart Automation™ / Authority Builder™ | |
| 366 | kicker | Unlimited growth | |
| 367 | h2 | One Standard. Six Systems. Unlimited Growth. | |
| 368 | body | Simplify, automate, and grow with confidence. Real-world mentorship for local business owners in Canonsburg, Washington County, and Pittsburgh. | |
| 370 | CTA | Book a free session | contact.html |
| 371 | CTA | See the six systems | systems/index.html |
| 385 | section label | From chaos to system | |
| 398 | kicker | From chaos to system | |
| 399 | h2 | You started your business for freedom, not to become your own employee. | |
| 400 | body | Running a business without structure or support burns out even the best entrepreneurs. That's where Stradigi steps in. | |
| 410 | h2 | Who we help | |
| 411 | sub | Built for local entrepreneurs who are serious about growth but overwhelmed by the day to day. | |
| 417-418 | card | Home service companies / Roofing, remodeling, landscaping, HVAC. | |
| 424-425 | card | Health & wellness professionals / Chiropractors, therapists, studios. | |
| 431-432 | card | Trades and contractors / The people who do the work. | |
| 438-439 | card | Professional service firms / Law, finance, real estate, marketing. | |
| 446-449 | band | plane band, ghost word "Stradigi" | aria-hidden |
| 454 | h2 | How it works | |
| 455 | sub | No pressure, no long-term contracts. Just a clear path from conversation to results. | |
| 459-461 | step | Step 1 / Free mentoring session / 2 to 3 sessions, completely free, to understand where you are and where you want to go. | |
| 464-466 | step | Step 2 / We map your systems / Together we identify which of the six systems will move your business forward first. | |
| 469-471 | step | Step 3 / Systems go live / Mentorship, structure, and automation working together, with ongoing support along the way. | |
| 483 | eyebrow | Watch it come together | |
| 484 | h2 | We don't hand you software. We install systems. | |
| 485 | sub | Keep scrolling: six systems, placed one at a time, the same way we build them into your business. | |
| 489-494 | list | Growth Mentorship™ / Smart Automation™ / Authority Builder™ / Business Engine™ / Financial Clarity System™ / Productivity Powerhouse™ | |
| JS-injected | chip | Built -> Automated (js/motion-bands.js:75-90,102-115) | systems/index.html |
| 503 | h2 | The Stradigi Success System™ | |
| 504 | sub | Growth Mentorship™ is where every partnership begins. The other five get implemented once mentoring finds the gap. | |
| 509-512 | card | Growth Mentorship™ / Real-world guidance and accountability to grow strategically. Two to three free mentoring sessions, then a personalized growth roadmap. / Start here → | systems/growth-mentorship.html |
| 515-516 | card | Smart Automation™ / AI-powered tools that save hours every week. | systems/smart-automation.html |
| 519-520 | card | Authority Builder™ / Local visibility, reviews, and reputation. | systems/authority-builder.html |
| 523-524 | card | Business Engine™ / All-in-one automation and CRM. | systems/business-engine.html |
| 527-528 | card | Financial Clarity System™ / Bookkeeping and financial insight, made simple. | systems/financial-clarity-system.html |
| 531-532 | card | Productivity Powerhouse™ / Organize and optimize your tech stack, from Google Workspace to WordPress. | systems/productivity-powerhouse.html |
| 548 | eyebrow | Built by an operator | |
| 549 | h2 | Built by an entrepreneur who's been there | |
| 545 | caption | Jason Tapolci, Founder | |
| 550 | body | I started Stradigi because I know exactly what it feels like to be trapped in your own business, too busy keeping it alive to actually make it grow. I've built, scaled, and sold companies, and now my focus is helping local small business owners find the same freedom, structure, and clarity that changed my path. Stradigi is more than consulting. It's mentorship and systems that actually work in the real world. | |
| 551 | CTA | More about Jason → | about.html |
| 559 | eyebrow | Trusted by real local businesses | |
| 560 | h2 | Real local businesses. Real results. | |
| 569-572 | quote | "Jason helped us double our enrollment and finally structure the business so I could focus on teaching again." Noah McCracken, Excel Martial Arts | SoT s11 OPEN |
| 579-580 | quote | "With Stradigi's systems, I run my chiropractic practice more efficiently than ever." Dr. Marcus Robinson, Robinson Chiropractic | SoT s11 OPEN |
| 584-585 | quote | "Jason showed us how to track our jobs, manage cash flow, and plan for growth." Linda Ahrens, Smart Contractors Inc. | SoT s11 OPEN |
| 594 | h2 | Simple, flexible plans | |
| 595 | sub | No long-term contracts. Adjust or cancel anytime. | |
| 599-601 | plan | Core / $197 struck, $97 /mo / CRM, contact management, unified messaging, calendar, scheduling, task management, reports. | |
| 604-606 | plan | Plus / $394 struck, $297 /mo / Core, plus marketing, social media manager, email campaigns, reputation manager, automation. | list shortened vs SoT |
| 609-611 | plan | Pro / $528 struck, $397 /mo / Plus, plus sites, funnels, websites, stores. | |
| 614 | note | AI-Voice Agent and AI-Chat Agent add-ons available at $97/mo each, usage rates may apply. Done-for-you services (mentoring, marketing, bookkeeping, IT) are quoted per business, call for pricing. | |
| 615 | CTA | Full pricing details → | pricing.html |
| 622-624 | mark band | The mark / One Standard. Six Systems. Unlimited Growth. / The same mark that opened this page, now in your hands. / Drag to spin | |
| 639-641 | panel | New to Stradigi? / Start with a free mentoring session. No pressure, no sales pitch, just a conversation about your business. / Book a free session | contact.html |
| 644-646 | panel | Already know what you need? / Look at the six systems and pricing above, then reach out to get started. / Call 724-209-7020 | tel:7242097020 |
| 657 | footer | Helping small business owners across Canonsburg, Washington County, and Pittsburgh simplify growth, automate operations, and work on their business instead of in it. | |
| 660-667 | footer | Systems: six names with ™ | six systems/*.html links |
| 671-676 | footer | Company: About / Pricing / Blog / Contact | about.html / pricing.html / blog/index.html / contact.html |
| 680-684 | footer | 2400 Ansys Dr, Suite 102, Canonsburg, PA 15317 / 724-209-7020 / Mon–Sun, 9am–5pm | tel:7242097020 |
| 689 | footer | © 2026 Stradigi, LLC. All rights reserved. | |

Offer rows: 74 (counted from the table above). Primary CTA is "Book a free session" (contact.html) in four places (320, 332, 370, 641); the second ask is "Call 724-209-7020" (646).
