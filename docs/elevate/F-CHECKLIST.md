# F-CHECKLIST.md: F1-F33 run line by line (superbrain-website-failure-modes-sop.md section 1 and section 3), elevate-1221 HEAD ff9c40d (round 6 build)

Tier: review preview, not ship (answer key header). Verdicts: PASS / PARTIAL / FAIL / N/A / NOT EVIDENCED. Evidence root: /Users/keenoarrington/super-brain/knowledge/2026-12-21/website-elevate/ (proof/after-r6, critics/). Nothing pushed. Re-run on the round 6 build; judge R6 (critics/FINAL-JUDGE-R6.md) is the latest independent read. Rows with no new evidence are carried over from the round 5 run and say so.

Coverage: this checklist covers the round 6 build (ff9c40d, version 20261222e). Round 7 will be re-stamped. Judge R6 marked the round 5 run of this paper stale (C21: run on d8161b1, not the round 6 HEAD); this is the re-run, and no judge has re-read it yet.

| F | Rule in one line | Verdict | Evidence |
|---|---|---|---|
| F1 | Every round visibly changes the browser view | PASS | Each round changed hero or band stills (LOOK-LOG.md). Round 6 changed the crane, the hero lock, and the first frame. The R6 judge says a clear win, not decisive (NO on blown away). |
| F2 | Stable and live preview URLs in the first message | NOT EVIDENCED | Key plans a local LAN preview on :8791; no preview URL or 12-hour times are recorded in the run files. Harness servers were ephemeral ports. |
| F3 | ETAs state clock time and conditions, move openly | NOT EVIDENCED | Key has a clock; no slide record found. |
| F4 | Stall watcher armed at launch | NOT EVIDENCED | Key section 5 requires it; RUN-STATE.json is not on disk. |
| F5 | Gate never shares a port or process group with the preview | PASS | Harness ran on its own server (proof/after-r6/INDEX.txt shows 127.0.0.1:60673), one heavy lock per round. |
| F6 | Fidelity tier named | PASS | "review preview, not ship" in the key header. |
| F7 | Keeno's score is the only score | PASS | No builder score counted; judge gave verdicts, not a score. Keeno has not yet looked. |
| F8 | No approval-raising tools in unattended briefs | PASS | All 26 BRIEF files in the run folder carry the approval-raising-tools ban (grep, 12-22); no browser-pane step in the record. |
| F9 | No rm with a variable | PASS | grep of tools/ for rm with a variable target found nothing. |
| F10 | Client-first look | PASS | css/tokens.css is byte-identical to baseline; baseline is Stradigi's own 12-14 build; no house style imported. |
| F11 | Requirement ledger from Keeno's words | PARTIAL | The answer key sections 1 and 7 carry his asks as numbers; no numbered ledger with per-line evidence was kept. Judge R6 still has C6 (phone pre-scroll 1.71 MB against 1.5 MB, uncompressed), C11, C12 and C13 at PARTIAL (critics/FINAL-JUDGE-R6.md section 4). |
| F12 | The one-line brand idea on screen one | PASS | Hero keeps the "One standard" line and the six named systems; copy only deleted, never added (FACT-DIFF.md). |
| F13 | Inventory before a rework (combine trap) | PASS | 28-row baseline inventory in EFFECTS.md; the four signature moments are all present. |
| F14 | Photo bar | N/A | No photographs added or changed; only four stills added as no-JS and reduced-motion fallbacks: two wordmark (assets/img/wordmark-still*.jpg) and, in round 6, two crane (assets/img/crane-still*.jpg). |
| F15 | A gate failure is fixed in the design, not by degrading the look | PARTIAL | LCP fix (db1a723) moved motion modules after poster paint without changing the look. Round 6 lit the first frame at both widths (judge R6). Open: a short empty first paint before the poster, about half a second on a slow phone (pair 023), and the laptop opening still matches 12-14. |
| F16 | Motion never swapped for a static piece | PASS | The plane band became a richer 3D wordmark flythrough; film, dissolve, crane and mark all remain. |
| F17 | Decide design calls; ask only for gated things | PASS | No design questions recorded; held list is publishing, spend, claims, remotes, sending to Jason. |
| F18 | Check who the real people are before stand-in photos | N/A | No people photos added (answer key section 2, R4). |
| F19 | Do not promise words from a source not in hand | N/A | No quotes sourced this run. |
| F20 | Scroll sequence test (click, scroll, click) at 1440/1920/2560, Chromium and WebKit | PARTIAL | nopin N1, N14 S2 and N14 S6 PASS at 320/393/440 phone widths (round 6 gesture stage; separate one-width reruns not done). Desktop 1440/1920/2560 sequence test not run. |
| F21 | One scroll owner | PARTIAL | Lenis is desktop wheel only, off on touch (M21), and the phone walk passes; no desktop sequence walk (see F20). |
| F22 | Verified means loaded and looked at, per surface | PASS | Judge R6 opened 36 of 82 pairs, the first-1.5-second strips at both widths and 12 sampled frames from each scroll recording; the unlooked list is in LOOK-LOG.md and FINAL-JUDGE-R6.md section 5. |
| F23 | Gate, then commit in separate steps | NOT EVIDENCED | Commit history shows gate runs between rounds; the order of individual commands was not recorded. |
| F24 | Tooling capped at a third of a round | NOT EVIDENCED | Not measured; the B3 harness is proof tooling kept in the super-brain, not the product tree. |
| F25 | One heavy hold at a time | PASS | One lock per harness run (integrator notes R2-R6; after-r6: 14 of 14 stages OK, 1 lock). |
| F26 | Every sentence traces to the source of truth | PASS | after-r6/FACT-DIFF.md: 0 added facts (4 re-cut lines ruled in at round 3, 12 deleted). Judge R6 re-counted "$" 7 = 7 and "trial" 0 = 0 and found the pricing.html and interior page diffs empty. ("%" 0 = 0 is carried from round 5.) |
| F27 | Replit task starts by reading the Replit SOP | N/A | Nothing deployed (R5 amended). |
| F28 | New-Repl wiring | N/A | Nothing deployed. |
| F29 | Check the Replit workspace before writing | N/A | Nothing deployed. |
| F30 | Never type secrets | PASS | None typed; static site needs none. |
| F31 | Do not claim live until loaded | N/A | No publish; reflog shows no push since 12-14 and remotes match baseline (FINAL-JUDGE C23). |
| F32 | Gesture matrix: no straight-swipe-only claims | PARTIAL | Vertical walks only. Diagonals, WebKit touch, mark drag vs scroll and testimonial swipe are listed notMeasured. No phone-behaviour sentence in client copy (FOR-JASON.md makes none). |
| F33 | Effect inventory table with no empty or one-shot phone row; his own phone recording on file | PARTIAL | Table has a Phone column filled for every live row (EFFECTS.md); none is a one-shot, M29 and M31 run scroll-bound on phone. No recording from his own phone exists yet. |

Tally of F1-F33: PASS 15, PARTIAL 6 (F11, F15, F20, F21, F32, F33), N/A 7, NOT EVIDENCED 5 (F2, F3, F4, F23, F24), FAIL 0.

Section 3 checklist (items 1-18), by number: 1 PASS (tier named). 2 PARTIAL (see F11). 3 PASS (baseline is the client's own 12-14 look). 4 PASS (facts: source of truth). 5 PASS (approvals sweep; footer in the briefs). 6 NOT EVIDENCED (previews and ETAs). 7 N/A (no deployment). 8 PASS (visible change each round). 9 PARTIAL (judge looked at stills; the lead's own looks are not logged live, see LOOK-LOG.md). 10 PARTIAL (F15). 11 NOT EVIDENCED. 12 PARTIAL (F20: phone widths only; reduced-motion and no-JS stills exist but were not opened by the judge). 13 PARTIAL (answer key checks C1-C24: see FINAL-JUDGE-R6.md. It marked C17, C21, C22 and C24 as stale against the round 5 papers; PATHS-ELEVATE.md with path-check.txt, this checklist, LOOK-LOG.md and FOR-JASON.md were refreshed on ff9c40d after that ruling, and nothing here counts as closed until a judge re-reads them. path-check.txt still ends NOT DONE with 16 rows NOT WALKED, so C17 stays open by design). 14 PASS (fact gate green; the SOP's "no em or en dashes on visible pages" was not separately scanned: NOT EVIDENCED). 15 NOT EVIDENCED (previews). 16 N/A. 17 PARTIAL (F32). 18 PARTIAL (F33).
