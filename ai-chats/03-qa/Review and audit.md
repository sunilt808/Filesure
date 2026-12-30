#Act as senior dev ,qa, data-analyst,frontend dev,ca and buisness owner and architect audit and review it

# 7-Role Review — FileSure Company Story (`improvements` branch)

- **Repo / branch:** `D:\Shadowfox\filesure`, branch `improvements`, HEAD `401a4cc` (P3), preceded by `5c76c53` (P2), `554b6e8` (P1), `2b1e022` (baseline). `git remote -v` is **empty** (nothing pushed).
- **Review date / deadline:** Reviewed `2026-12-30` (local clock measured `23:17` IST, leaving ~24h40m to brief deadline **Thursday, 31 December 2026, 11:59 PM India time**).
- **Review scope:** Independent verification of Gemini's Phase 1–3 execution (`P1.1–P3.5`), our own steering specs (`tmp/phase-1-core-fixes.md`, `tmp/phase-2-features.md`, `tmp/phase-3-polish-submit.md`), Gemini's QA claims (`tmp/verify-phase*.py`), `README.md`, and `ai-chats/` against the official brief (`tmp/project-reqs`).
- **No production code edited:** `src/` and `ai-chats/` were left untouched. Working tree verified clean (`git status --short --branch` → `## improvements`).
- **User directive honored:** Share URLs / share-link reachability are intentionally excluded from this report per your instruction.

### Verification methods actually run (not assumed)

1. `npx tsc -b --noEmit`, `npx eslint .`, `npm test` (33/33 Vitest tests pass), `npm run build` — all green.
2. Playwright (Chromium) against production preview (`127.0.0.1:4173`) and dev server (`localhost:5173`), viewports `1280px`, `360px`, `320px` — **0 console errors and 0 page errors** across every run (including XSS, stress, and malformed-input runs).
3. Real print PDFs generated via Chromium `page.pdf({ format: 'A4', printBackground: true })` and inspected with PyMuPDF (`fitz`). Evidence saved in `tmp/review-evidence/` (`probe-results.json`, `probe-extra.json`, `logic-final.json`, `browser-final.json`, `last-tiny.json`, `*.pdf`, `*.png`, `fixtures/`).
4. Direct `vite-node` execution of `src/logic/*` on targeted domain edge cases and stress datasets.

---

## Provenance tags used in this report

The brief's largest rubric slice (**AI steering = 35 / 100**) judges *how well you steered AI*, including how you handled mistakes in AI-written code **and** mistakes in your own prompts/specs. So provenance is tagged honestly:

| Tag | Meaning | Owner of fix |
|---|---|---|
| `[CODE]` | Implementation defect in `src/` relative to intended/spec behavior | Code edit + test |
| `[SPEC-DEV]` | Gemini deviated from an explicit instruction in our P1/P2/P3 spec | Code edit + test; cite spec line |
| `[SPEC-FLAW]` | Our phase spec itself prescribed a buggy rule or contradicted itself, and Gemini followed the spec | Fix spec rule + code together; own it in README/video |
| `[QA-GAP]` | Gemini's verification script ran for real, but asserted the wrong/narrow thing (or lives only in gitignored `tmp/`) | Strengthen test + commit script to `scripts/` |
| `[HUMAN]` | Deliverable only the user can produce (account exports, video, push, deploy) | Human action only |

**Bottom-line provenance:** Most serious code bugs are either fragile logic that passed Gemini's narrow browser scripts (`[CODE]` + `[QA-GAP]`) or rules our own specs prescribed/contradicted and Gemini implemented literally (`[SPEC-FLAW]`). Pure unprovoked `[SPEC-DEV]` items are specific and listed in Section 8. For the 35-point AI-steering score, owning `[SPEC-FLAW]` items openly and showing the review → fix → verify loop is much stronger than hiding them.

---

## 0. Executive Verdict — read this before touching any code

### Two different questions

1. **Is the app good?** **Yes — on its core path it is genuinely solid.** The made-up Tarangini story tells itself in under a minute on laptop and phone; there is zero horizontal page overflow down to 320px; unit outlier `S1239` is auto-corrected with hatched bars, table, and exact footnotes; `S1081` dedupe, `S1171` revision, `FY 2020-21` gap, and `S1190` loan conflict all work and are unit-tested; Phase 2–3 features (severity chips with `aria-pressed`, timeline category filter, As-filed/Corrected toggle, lazy charts, print stylesheet, bounded chips) are largely implemented; XSS is safe in real DOM; restoring the clean sample to chart bars takes **177–211 ms** (under the 300 ms budget).
2. **Will the project be reviewed and score well as it stands right now?** **No — it is exposed to a hard "not reviewed" outcome and a weak AI-steering score.**
   - Brief hard gate: **"Without the AI chats and the video, the project is not reviewed."** `ai-chats/` currently holds **mostly prompts, extracted plan docs, and PDF research reports — not full unedited `.md` chat transcripts** for most conversations (Section 6). Only one OpenCode build session has an exported transcript. The Gemini sessions that wrote most of the `improvements` code are **not exported at all**.
   - `git remote -v` is empty (no GitHub repository configured, zero commits pushed). `README.md:5–6` still contain literal placeholders (`add your Vercel URL here after deploy`, `run npm run dev and capture...`).
   - Real bugs survived Gemini's QA because its scripts asserted narrow proxies:
     - Print QA activated `Accounts only` and only checked *issue* cards, never checking that non-account timeline years vanished from the PDF.
     - Stress QA checked DOM count and *unplaced* paragraph length on a fixture that collapsed 5,000 records into **2** issue cards — while one issue `<p>` held **16,461 characters**.

### Strict priority order before deadline

| Order | What | Why | Est. time | Owner |
|---|---|---|---|---|
| **P0-A** | Export **all** AI conversations as verbatim `.md` into `ai-chats/` + clean `ai-chats/README.md` placeholders | Brief hard gate (`Without the AI chats and the video, the project is not reviewed`) + 35-pt steering evidence | 30–45 min | **Human** (`[HUMAN]`) |
| **P0-B** | Create public GitHub repo, push `improvements` and merge/set default branch so cloning the repo default branch shows the finished app | Public repo required; nothing pushed now | 10 min | **Human** (`[HUMAN]`) |
| **P0-C** | Must-fix code pass (`FIX-01`…`FIX-12`, Section 7.1): U6 print guard, render/message caps, unit-outlier headline honesty + neighbour blame, count alignment, print header/source note + dead paper refs, file-input focus ring + mobile Load link, S4 coverage note, P2.4 tooltip/label deviations, shareholder alignment, loan/footer copy | High-impact bugs a reviewer hits within 10 minutes | 2.5–3.5 h with tests (can run parallel to your P0-A exports) | Code — needs your explicit approval before touching `src/` |
| **P0-D** | Update `README.md` (live link, screenshots, `{}` behavior, units, `loans.ts` data flow, DOM XSS note, honest known limits); deploy live link (no sign-in) | Brief deliverables + presentation | 20–30 min | Human + README edits |
| **P0-E** | Record 5–10 min camera-on unscripted video (architecture, a real AI bug you caught and steered, 360px phone view, print PDF, custom JSON load) | Brief hard gate (`video`) + AI steering narrative | 45–60 min | **Human** (`[HUMAN]`) |
| **P1** | Domain hardening (`FIX-13`+ / Section 7.2 items folded into FIX-10/11 or optional extras) if hours remain after P0 is safe, committed, and exported | Pushes functionality/steering from very good to excellent | 1.5–2.5 h | Code + tests |

---

## 1. Rubric scores (transparent, weight-exact)

Brief weights: **AI steering 35, System architecture 20, Functionality 20, Presentation 15, Design 10** (total 100).

> **Hard-gate caveat:** If a reviewer applies *"Without the AI chats and the video, the project is not reviewed"* to the current `ai-chats/` package, **the numeric rubric is never applied (effective 0/100)**. Scores below assume the reviewer opens the rubric.

| Criterion (weight) | Now (as-is) | After code pass only | After code pass + full `.md` chat exports | After extra P1 domain hardening too |
|---|---|---|---|---|
| **AI steering (35)** | **19.0** | 19.0 | **28.5** | **30.0** |
| **System architecture (20)** | **15.0** | 17.5 | 17.5 | 18.5 |
| **Functionality (20)** | **13.5** | 18.0 | 18.0 | 19.0 |
| **Presentation (15)** | **10.5** | 13.5 | 13.5 | 14.0 |
| **Design (10)** | **7.0** | 8.5 | 8.5 | 8.5 |
| **Total (/100)** | **65.0** | **76.5** | **86.0** | **90.0** |

### Score justification (now → target)

- **AI steering (19.0 → 28.5 → 30.0)**
  - *Now (19.0):* Prompt/spec quality itself is strong (`tmp/phase-*.md` have exact fixtures, line numbers, acceptance checks, regression guards, anti-hallucination instructions; `ai-chats/02-build/02-opencode-build-session.md` + `.json` is a proper verbatim export). But as a **package** `ai-chats/` cannot show most of that steering: only 1 full transcript exists; prompt-only files carry literal placeholders like `Prompt saved *(export full session transcript as .md)*`; research outputs are PDFs; and Gemini's Phase 1–3 execution chats are absent. Our specs also contained real contradictions (P1.5 vs P2.3 counts, P2.3 rule 2 self-contradiction, P3.3 CSS snippet vs prose, P2.2 `filed`-sorted shareholder trail), and Gemini's "done" claims were accepted without an independent pass until now.
  - *With full verbatim `.md` exports (28.5):* Reviewers can actually read the multi-tool loop: research → Claude architecture plan → OpenCode phased build → P1–P3 bug-dissection specs → Gemini execution → independent review and fixes. That is legitimately strong steering. Export the OpenCode planning/review session **last** (after code fixes) so it also captures this review and fix cycle verbatim.
- **System architecture (15.0 → 17.5 → 18.5)**
  - *Strengths:* Clean pure pipeline `parse → normalise → issues → story → view` → presentational React; typed `Story`/`YearRow` contracts; pure Node-testable logic (33 unit tests); lazy `Charts` chunk behind `<Suspense>`; unmodified `src/data/filings.json`; client-only processing; `rawText` single source for JSON download; bad JSON preserves prior story.
  - *Deductions now:* Count invariants split between `story.ts:141–142` and `Issues.tsx:31–36`; loan pairing computed twice (`Timeline.tsx:24` calls `pairLoans` unmemoized while `story.ts` runs `summarizeLoans`); `mixed-units` reads post-correction `f.unit` (`issues.ts:534`); unbounded ID joins in `issue.message` while chips separately cap at 15 (`issues.ts:179` vs `Issues.tsx:138`); `story.years` skips gaps >10 years (`story.ts:30–48`) while `detectMissingYears` (`issues.ts:378–388`) creates High issues pointing at an omitted `fy`; browser QA scripts not in committed test suite.
- **Functionality (13.5 → 18.0 → 19.0)**
  - *Now:* Core loop and happy-path custom loads work reliably. Material failures: `Accounts only` filter silently removes non-account years from printed PDF (`H-03`); realistic 5k stress breaks DOM (`13,065` vs `<5,000`) and page-height (`144,728px` vs `<60,000px`) budgets (`H-04`); headline growth asserts `+2,650%` on unit-suspect data (`H-05`); Summary KPIs disagree with chip counts for ≥2 invalid records (`H-06`); late-filed annual return moves FY and triggers false `"none for FY 2016-17"` note (`M-01`); P2.4 tooltip deviations (`L-03`); partial-repayment/lender-suffix loan misses (`M-03`); `"Loan not paid"` classified as repaid (`M-05`); >10-year gap YoY/badge issues (`M-07`).
- **Presentation (10.5 → 13.5 → 14.0)**
  - *Strengths:* Four-sentence story arc; plain-English handling on every issue; chip labels match badges (`High priority` / `Check` / `Note`); hatching explained with exact `₹8.91 L` in footnote; captioned table for charts; made-up-company disclaimer; clean 7-page sample PDF with **zero blank pages**.
  - *Deductions now:* Print header lacks date and MCA verification source note; paper references point to hidden UI (`Download JSON`, `"All filings as filed below"`) hiding unplaced IDs 31+ on paper; `story.note` replaces unverified caution; footer says `"All figures are shown in ₹ lakh"` while loans show `₹1.2 crore`; `"Repaid 30 Jun 2019"` shown under `Date conflict — verify`; shareholder numbers drift up to **71px** from FY labels; `FY 20-21` gap footnote vs `FY 2020-21` elsewhere; README placeholders and stale `{}` claim.
- **Design (7.0 → 8.5)**
  - *Strengths:* Restrained financial palette (teal `#0f6b66`, loss red, warm paper), clear hierarchy and card rhythm, mode-aware legend (hatch swatch correctly hidden in As-filed mode `Charts.tsx:170–181`), `role="group"` + `aria-label` + `aria-pressed` on filter chips at 44px height desktop and mobile, `scroll-mt-20` anchor offset works, captioned tables, **0 horizontal page overflow** at 360px/320px (wide table properly inside `overflow-x-auto`).
  - *Deductions now:* File upload control has **zero visible keyboard focus indicator** (WCAG 2.4.7 fail); textarea loses outline and shifts only 1px border color; upload form buried **9,200px** down a **9,868px** phone page with no mobile nav link (section links `hidden` below `sm`); contradictory card copy (`"No accounts filed ... gap"` above a ₹1 crore loan); 3 High unit cards for one `₹40 L` outlier; generic `"Missing required fields"` on Unplaced card for wrong reasons; Timeline badge links 32px tall on desktop; revealed issue gets no highlight.

---

## 2. Fairness audit of Gemini's work & QA claims

Gemini **did not fake QA**. Its scripts `tmp/verify-phase1.py`, `tmp/verify-phase2.py`, `tmp/verify-phase3.py` really ran, it expanded unit tests from 17 to **33 passing tests**, and its build/lint/TypeScript checks are clean. The gaps are **assertion narrowness** and two uncommitted docs/test obligations.

| Gemini claim / area | Independent verification | Verdict |
|---|---|---|
| Build, `tsc`, ESLint, 33 unit tests | Re-ran all — pass | **True** |
| XSS safe in DOM; test name fixed | `logic.test.ts:238` is now `'preserves literal HTML-like strings without executing them (rendered as text by React)'` — accurate. Real DOM XSS probe: 0 `window.__x*` flags, 0 injected `main script/img/[on*]` nodes, payload text literal | **Code + test rename True**; P3.5 README XSS note **missing** (`L-08`) |
| P3.3 print shows all issues regardless of filter | `Issues.tsx:136–144` keeps all `<li>`s mounted (`hidden print:block`); Unplaced block `Issues.tsx:93–97` also `hidden print:block`. Verified PDF with `Check`/`High` filters contains off-filter `S1081` and `BAD-UNPLACED-XYZ` | **True for Issues + Unplaced — credit** |
| P3.3 print guard for timeline filters | `Timeline.tsx:96–97` maps `visibleYears` (filtered array), unmounting hidden years; no `beforeprint` reset in `App.tsx`. `Accounts only` PDF dropped FY 2019-20 non-account events | **Incomplete — real Guard 1 failure** (`H-03`) |
| P3.1 stress budgets | Restore **177–211 ms** ✓, closed `<details>` `<li>` = **0** ✓, Unplaced IDs capped at 30 ✓. But Gemini's 5k fixture put everything into 1 FY collapsing into **2** issue cards (DOM `249`), hiding a **16,461-char** issue `<p>`; Gemini only measured unplaced `<p>` length. Realistic 5k → **13,065 DOM els, 144,728px height** | **Numbers real on its fixture; fixture hid failure modes** (`[QA-GAP]`) |
| P2.2 shareholder strip on sample | Renders `2 → 2 → 5` (`FY 16-17`, `FY 17-18`, `FY 22-23`) — earlier "missing" scare was CSS `uppercase` + `innerText` | Renders ✓; alignment (`L-04`) and `filed`-sort flaws remain |
| P2.3/P2.5 chips accessible, 44px | `role="group"`, `aria-label`, `aria-pressed` present on Issues & Timeline filter chips; measured height **44px** desktop and mobile | **True** (Timeline issue *badge links* are 32px desktop — minor `L-07`) |
| Mobile `360px` no horizontal scroll | Confirmed at `360px` and `320px`: `scrollWidth === innerWidth`, **0 non-table overflowing elements**, table inside `overflow-x-auto` (`right: 344 < 360`) | **True — credit** (`overflow-x: clip` `index.css:15` + wrapper) |
| P2.4 As-filed toggle basics | Toggle works, resets on story change, hidden with 0 corrections, hatching & hatch legend hidden in As-filed mode; As-filed footnote **is** in PDF (`As-filed view` text present — earlier `pdfHasAsFiledFooter: false` flag was a wrong search needle) | **Mostly true**; tooltip content, KPI/table-basis label, `FY 20-21` footnote deviate (`L-03`) |

Also note: all of Gemini's browser QA scripts live in **gitignored `tmp/`**, so no reviewer or CI job ever runs them. Commit a clean browser check under `scripts/` if you want QA credit.

---

## 3. Consolidated findings register (deduplicated)

Every finding below was independently reproduced in this review. The 7 role reviews in Section 4 reference these IDs (`H-xx`, `M-xx`, `L-xx`) so fixes happen once and nothing is double-counted.

### 3.1 High severity & submission blockers

#### `H-01` — Hard gate: `ai-chats/` lacks full unedited `.md` chat transcripts for most conversations — Blocker `[HUMAN]`
- **Evidence:**
  - Only one full session exported: `ai-chats/02-build/02-opencode-build-session.md` (727 KB) + raw `.json` (1.49 MB; 180 messages, 4 typed user prompts, `opencode/big-pickle`). Good format.
  - Prompt-only `.md` files without chat replies: `01-research/01-initial-research-prompt.md` (1,472 B), `01-research/02-research-and-execution-prompt.md` (5,551 B), `02-build/00-planning-prompt.md`, `02-build/01-build-prompt.md`, `03-qa/01-qa-prompt.md` (1,189 B).
  - `02-build/plan/*` are Claude's extracted plan artifacts, not the Claude conversation transcript.
  - `01-research/reports/` has research **PDFs** (`02-perplexity-research-report.pdf` 1,035,766 B, `FileSure Company Story — Research Report.pdf` 1,035,766 B — different MD5s, so not byte-identical, likely same-size exports; `03-chatgpt-research-report.pdf`, `04-gemini...pdf`) and `01-deepseek...md`. Brief explicitly says `.md` transcripts showing user's messages, **not PDFs**. Clean up duplicate-looking PDFs once proper `.md` transcripts exist.
  - Missing entirely: (a) Gemini Phase 1–3 build/fix/QA session `.md` transcripts (which wrote most code on `improvements`); (b) this OpenCode planning/steering/review session `ses_d38880d16ffe4t8K0J7kwiL6BC`; (c) Claude planning full chat `.md`; (d) research chats in `.md` with user's full messages.
  - `ai-chats/README.md` openly contains placeholders (`Prompt saved *(add full chat export + share link)*`, `Prompt saved *(export full session transcript as .md)*`). Honesty here is commendable, but placeholders must be replaced by real exports.
- **Rule from brief:** `"Every conversation you had with AI for this task, unedited."` / `"Don't ask the AI to write out the chat for you: that is a rewrite"` / `"We need Markdown, not PDF or screenshots"` / `"Without the AI chats and the video, the project is not reviewed"`.
- Full remediation steps and exact `opencode export` commands: Section 6.

#### `H-02` — Hard gates: no git remote, nothing pushed, live link / screenshots placeholders, video missing — Blocker `[HUMAN]`
- `git remote -v` empty; commits `401a4cc`, `5c76c53`, `554b6e8`, `2b1e022` exist locally on `improvements` only.
- `README.md:5`: `Live link: add your Vercel URL here after deploy...`; `README.md:6`: `Screenshot: run npm run dev and capture the desktop and 360px views.`
- Brief requires public GitHub code repository, hosted live link without sign-in, video, and `.md` AI chats. Ensure the GitHub **default branch** (or merge `improvements` → `main`) contains the finished code so a reviewer cloning default branch gets the real app.

#### `H-03` — U6 Timeline filter silently removes non-account years from printed PDF — High `[SPEC-DEV]` `[QA-GAP]`
- **Where:** `Timeline.tsx:96–97` renders `visibleYears` (filtered list), unmounting non-matching `<li>`s; `view.ts:59–64` `filterTimelineYears` for `'accounts'` keeps only `row.status === 'accounts' || row.events.some((e) => e.kind === 'accounts')` (note: inside `filterTimelineYears` it checks `row.events.some(e => e.kind === 'accounts')` on non-accounts rows — effectively accounts years); `App.tsx` has no `beforeprint` reset of timeline filter.
- **Repro (paste into Try your own filings):**
  ```json
  {"company":"U6 Print Repro","filings":[
    {"id":"ACC-A","form":"AOC-4","filed":"2019-09-01","financial_year":"2018-19","unit":"lakhs","revenue":100,"profit":10},
    {"id":"LOAN-1920","form":"CHG-1","filed":"2019-11-20","financial_year":"2019-20","lender":"Test Bank","amount_inr":5000000},
    {"id":"ACC-B","form":"AOC-4","filed":"2021-09-01","financial_year":"2020-21","unit":"lakhs","revenue":120,"profit":12}
  ]}
  ```
- **Expected vs actual:** Under `Accounts only`, screen shows accounts years only (correct), and printed brief must still include complete timeline (P3.3 spec `phase-3-polish-submit.md:133–139` Guard 1). Actual in our production test (separate fixture with `UniqueFormCodeXYZ` non-account event on FY 2019-20): DOM `<ol>` has only 2 year `<li>`s both on screen and under `print` media; `u6-filtered-print.pdf` (3 pages) **does not contain** the FY 2019-20 event.
- **Why Gemini missed it:** `verify-phase3.py` selected `Accounts only` before PDF but only asserted Issue counts in PDF — never asserted non-account timeline content in PDF text.

#### `H-04` — P3.1 stress budgets fail on realistic 5k & many-issue inputs; unbounded text blocks — High `[CODE]` `[QA-GAP]` (spec tension too)
- **Spec budgets (`phase-3-polish-submit.md:61–62`):** total DOM elements `< 5,000`; `<li>` in closed `<details>` = `0`; max unplaced ID paragraph `< 600` chars; page height `< 60,000 px`; restore fast (`< 300 ms` from P3.1 goal).
- **Measured in production build (`127.0.0.1:4173`):**

  | Fixture | Click→render (`click_ms`) | `totalEls` (<5,000) | Mounted vs visible issue `<li>` | Max issue `<p>` chars | Page height (`<60,000`) | Restore to bars (`<300ms`) |
  |---|---|---|---|---|---|---|
  | Gemini 5k (`_stress-gemini.json`) | 121.3 ms | 249 (pass) | 2 / 2 | **16,461** | 7,456 (pass) | 177.3 ms |
  | Realistic 5k (`_stress-realistic.json`) | 262.3 ms | **13,065 (FAIL)** | 35 / 20 | **8,856** | **144,728 px (FAIL)** | 211.2 ms |
  | Many-units 1,500 (`weird-unit-i`) | 206.9 ms | **13,744 (FAIL)** | **1,502 / 20** | **10,961** | 14,626 (pass) | 181.4 ms |

  At 360px viewport, realistic 5k page height grows to **235,740 px**.
- **Root causes (all verified):**
  1. `Summary.tsx:270` `{items.map(...)}` renders **all** loan rows without `.slice()` cap. Realistic 5k has **1,000 loan items** → Summary `<header>` alone measured **68,587 px** tall (~68 px/row × 1,000 rows).
  2. `Timeline.tsx:230` `{row.events.map(...)}` renders all events per year card uncapped. Realistic 5k has up to **250 events in one year** → Timeline `<section>` measured **59,836 px** tall despite having only 20 year cards.
  3. Unbounded ID concatenation inside `issue.message` strings, rendered raw at `Issues.tsx:164` `{issue.message}` (no cap, unlike `filingIds` chips capped at 15 at `Issues.tsx:138,169–174`):
     - `issues.ts:179` conflict: `group.map((f) => f.id).join(', ')` → `conflict-2023-24` message **16,461 chars** (lists `V0, V1, ..., V2499`).
     - `issues.ts:471` `loan-orphan-repayment`: joins all orphan IDs → 1,000 orphans = **8,856 chars** message in **one** issue.
     - `issues.ts:553` `date-formats` (`nonIso.map(f => f.id).join(', ')`) and `issues.ts:593` `derived-fy-note` (`derivedAccounts.map(f => f.id).join(', ')`): uncapped ID lists (1,500 distinct IDs → **10,961 chars** on many-units test).
  4. `Issues.tsx:136–144` mounts **all** `issues` `<li>`s in DOM (`hidden print:block` on off-page cards) so printing can include all issues (a deliberate P3.3 choice). Combined with ungrouped validation errors — `stressManyIssues1500units` gave 1,500 *different* unit strings (`weird-unit-0`…`weird-unit-1499`), and validation grouping groups by identical error text → **1,500 separate validation issues** → 1,502 mounted `<li>`s, `13,744` DOM nodes, and a PDF that would try to print 1,500+ cards.
  - **Spec tension `[SPEC-FLAW]` component:** P3.1 budget `<5,000` DOM nodes fights P3.3 rule (`phase-3-polish-submit.md:134`) "keep all `<li>` cards mounted" whenever a dataset produces >~1,000 issue cards. Fix by **grouping similar issues into far fewer cards** (below), not by breaking print-all.
- **What passed:** click→render is fast (121–262 ms on all three stress runs); restore to clean sample bars is **177–211 ms** (`<300 ms` pass); closed `<details>` `<li>` count = **0**; Unplaced inline ID paragraph capped at 30 IDs (`Issues.tsx:48`) ✓.

#### `H-05` — Summary headline claims `+2,650%` / `+9,900%` revenue jumps on figures flagged High `suspected-unit` — High `[CODE]`
- **Where:** `story.ts:115–133` builds growth sentence from `yoyRevenuePct` (`story.ts:303`) without checking `suspected-unit` warnings on the two years.
- **Repro (S8A):** Three accounts filings all declared `"unit": "lakhs"`: `B0` FY 2018-19 revenue `1000`, `B1` FY 2019-20 revenue `40`, `B2` FY 2020-21 revenue `1100` (profits scaled similarly, e.g. `100 / 4 / 110`).
- **Actual verbatim (`logic-final.json` `s8aSentences`):**
  - `"Started in FY 2018-19 with ₹100.0 L profit; revenue reached ₹1,100.0 L in FY 2020-21."`
  - `"Profit stayed positive in every year with accounts."`
  - `"Growth was uneven: revenue jumped 2650.0% in FY 2020-21 and fell 96.0% in FY 2019-20."`
  - `"3 things to check in the data: 3 high-priority items."`
- Alongside this, the issues' own handling text tells users to verify before trusting growth %, and S8D endpoint probe produced verbatim `"Revenue jumped 9900.0% in FY 2019-20."` under a High unit warning. **An executive or CA reading the top summary gets an explosive growth headline that the app itself says is untrustworthy.**

#### `H-06` — Summary KPI counts ≠ filter chip counts whenever ≥2 invalid records — High `[SPEC-FLAW]`
- **Where:** `story.ts:141–142` computes `issueCount = issues.length + invalidCount` and `highIssueCount = highIssues.length + invalidCount` (also used in Summary sentence 4 at `story.ts:147–148`). `Issues.tsx:31–36` computes `unplacedCardCount = hasUnplaced ? 1 : 0` and adds **1** to `allCount` and `highCount`.
- **Example:** 3 valid issues (2 High, 1 Medium) + 5 invalid records →
  - Chips show `All (4)` and `High priority (3)` (4 cards rendered: 3 issues + 1 Unplaced card).
  - Summary KPIs / sentence say `8` total and `7` high-priority items.
- **Provenance:** Direct spec contradiction. `phase-1-core-fixes.md` P1.5 locked `+ invalidCount` (`story.ts:141–142`, test `logic.test.ts:329` `'P1.5: enforces truthful summary counts...'`). `phase-2-features.md:95` repeated `highIssues.length + invalidRecords.length`, then lines `98–102` in the same section explicitly required `issues.length + (invalidRecords.length > 0 ? 1 : 0)` so `high + check + note = all` matches visible cards. Gemini implemented both halves in two different files.

### 3.2 Medium findings

#### `M-01` — Late-filed annual return missing `financial_year` gets wrong FY, unmarked on card, and causes false `"none for FY 2016-17"` claim — Medium `[SPEC-FLAW]` + `[CODE]`
- **Repro (S4):** Sample annual return `S1015` (`form: "Annual return"`, `filed: "2017-11-26"`) with `financial_year` deleted.
- **Where & mechanism:**
  - `normalise.ts:188–191` non-accounts branch calls `deriveFinancialYear(parsedDate.iso)` (filing-date April–March FY), mapping `2017-11-26` → `'2017-18'` and setting `fyDerived: true`, with **zero** `validationErrors`.
  - `issues.ts:571–583` annual-return coverage uses `f.financialYear` without distinguishing derived FY from explicitly filed FY → emits verbatim: `"Annual returns are in this file only for FY 2017-18, FY 2022-23; none for FY 2016-17, FY 2018-19, FY 2019-20, FY 2021-22, FY 2023-24, FY 2024-25."` (verified in `logic-final.json` `s4Notes`).
  - Result: `S1015` was FY 2016-17's annual return; the tool moved it to FY 2017-18's timeline card, asserted **none exists for FY 2016-17**, and rendered `view.ts:155–156` `"Annual return filed on 26 Nov 2017 (... shareholders)."` with **no derived-FY indicator** on Timeline (`(derived)` label exists only in `RawList.tsx:157`, which is hidden in print and collapsed by default).
- **Domain impact:** False statutory non-filing alarm for an annual return that is literally present in the uploaded file.

#### `M-02` — Orphan repayments collapsed into 1 Medium issue on 1st FY, huge message, no timeline doubt badge — Medium `[CODE]`
- **Where:** `issues.ts:469–475` (`loan-orphan-repayment`) sets `fy` to `unmatchedRepayments[0].financialYear` only and joins every orphan ID in one Medium issue. Other orphan years get no issue badge.
- `view.ts:122,128,148` `describeEvent` adds `" — date in doubt"` only for `conflictFilingUids` — orphan repayments are not in that set, so Timeline cards on other years say plain `"Loan marked repaid to X on <date>."` with zero warning that no registration was found.
- **Domain weight:** Multiple unmatched loan repayments (without matching borrowings on record) is a serious books-completeness question; a single Medium `Check` card on the first year underplays it.

#### `M-03` — Loan matching brittleness, partial repayments missed, duplicate unmemoized `pairLoans` — Medium `[SPEC-FLAW]` + `[CODE]`
- **Where:** `loans.ts:19` `normalizeLender` (basic lowercase/cleaning only — `"HDFC Bank"` vs `"HDFC Bank Ltd"` don't match), `loans.ts:23–43` exact lender key + exact `amount_inr` equality, `loans.ts:35` sort by `filed`, `:70,84` `regs.find` first-unused prior / future lookahead.
- **Consequences (verified in logic probes):**
  - Partial repayment (e.g., ₹50 lakh repaid against ₹1 crore charge — routine for bank term loans) never matches exact `amount` → original loan stays **Open** and repayment becomes **orphan** (inflating unmatched warnings on realistic 5k where `unmatched` was 1,000).
  - Slightly different lender string (`HDFC Bank Ltd.` vs `HDFC Bank`) splits into two groups → Open + orphan.
  - Greedy lookahead pairs repayment with first available reg or future reg without flagging ambiguity when multiple identical-amount loans are outstanding.
  - `Timeline.tsx:24` calls `pairLoans(story.events)` **unmemoized on every render**, duplicating `summarizeLoans` work already done in `story.ts` — two call paths computing loan relationships independently.

#### `M-04` — Numeric strings on non-accounts fields silently dropped without warning — Medium `[CODE]`
- **Where:** `normalise.ts:144–151` `readNumeric` rejects `typeof value !== 'number'`; `normalise.ts:225–228` only validates `revenue`/`profit` and only for accounts; `view.ts:125–127,136–139` only reads `amount_inr`, `raised_inr`, `capital_inr`, `shares`, `shareholders` when `typeof ... === 'number'`.
- **Actual:** `{"id":"L1","form":"CHG-1","filed":"2020-05-01","financial_year":"2019-20","lender":"ABC Bank","amount_inr":"5000000"}` is accepted (placed on timeline) with **no validation error**, but Timeline text renders `"Loan registered with ABC Bank on 1 May 2020."` — amount vanishes silently (`view.ts:145` falls back to `'Loan'`). Same for `shareholders: "15"` (shareholder count omitted at `view.ts:155`) and string `raised_inr`/`shares` on allotments.

#### `M-05` — Classifier polarity bug (`"Loan not paid"` / `"unpaid"` → `loan-repaid`) & MCA form-code gaps — Medium `[SPEC-FLAW]` + `[CODE]`
- **Where:** `normalise.ts:16`:
  ```ts
  if (/^chg[-\s]?4\b/.test(s) || (s.includes('loan') && /(repaid|repayment|closed|satisf|paid)/.test(s))) {
    return 'loan-repaid'
  }
  ```
- **Actual:** Any string containing `loan` and `paid` matches `/paid/` — including `"Loan not paid"` and `"unpaid"`. So a filing noting an unpaid loan can be classified as a **repayment** and fed into `pairLoans` as money repaid (`loans.ts`). Wrong polarity in financial classification is high-risk.
- **Also (`normalise.ts:8–35`):** common MCA form codes `DIR-12`, `DIR-3 KYC`, `MGT-14`, `SH-4`, `MR-1`, `INC-33`, `SPICe+` map to `'other'` rather than their director/resolution/transfer kinds (`MGT-7` *is* correctly mapped via `normalise.ts:13` — credit). Effect is generic description (`DIR-12 filed on ...` via `view.ts:161` — acceptable fallback, but real director changes filed as `DIR-12` won't trigger director-joined/left descriptions unless `kind` matches).

#### `M-06` — Identical financials under different IDs & dates flagged as High conflict — Medium `[CODE]`
- **Repro:** `A1` (`id: "A1"`, FY `2019-20`, filed `2020-09-10`, revenue `500`, profit `50`, `lakhs`) and `A2` (same figures & unit, filed `2020-09-12`, `id: "A2"`).
- **Where:** `issues.ts:35–45` `sameDetails` includes `filed` (metadata date) and `issues.ts:66–92` `dedupeById` keys only on `id`; conflict detector at `issues.ts:179` emits High `"FY 2019-20 has 2 different accounts filings (A1, A2) with no \"Revised\" note."`
- **Expected vs actual:** Revenue and profit are **identical** — this is a re-filing/duplicate lodgement with a later date, not conflicting numbers. Should be a Low note (`"Filed twice with identical figures; used latest filing A2"`) and select latest filing; reserve High conflict for differing financial figures.

#### `M-07` — Gap & missing-year inconsistencies (4 related manifestations) — Medium `[CODE]` + `[SPEC-FLAW]`
1. **>10-year omitted gaps give phantom YoY and dangling issue anchor (`S5A`):**
   - `story.ts:30–48` `buildOrderedFys` inserts missing FY rows only when `gap <= 10`, skipping gaps `> 10`.
   - `issues.ts:378–388` still emits High `missing-accounts-${gapStart}-${gapEnd}` with `fy: gapStart` — a year that is **not** in `story.years`, so no Timeline card with that badge target renders (and `Timeline` anchor navigation can't land on a missing-FY card).
   - Because intermediate years aren't in `years`, `story.ts:303` YoY loop compares adjacent *array* entries that are **14 calendar years apart**, producing e.g. `yoy = 100` across a 13-year hole (verified in S5A probe), and `Charts.tsx:117` gap footnote only inspects `visible` rows with `status === 'missing'`, so omitted years get **no** gap footnote either.
2. **Multi-year small gaps show badge on only first missing FY (`S5B`):** `issues.ts:414–419` sets `fy: first` of run; verified in `logic-final.json` `s5bYearIssues` — `2018-19` (`missing`) has `issueIds: ["missing-accounts-2018-19-2020-21"]` while `2019-20` and `2020-21` (`missing`) both have `issueIds: []` despite the issue title covering all 3 years.
3. **Unplaced AOC-4 vs `"No accounts filed"` High contradiction:** `detectMissingYears(accounts)` (`issues.ts:364–367`) only receives resolved valid `accounts`. If FY 2020-21's AOC-4 lands in Unplaced (e.g., invalid date or non-numeric `revenue` — `normalise.ts:148`), `issues.ts:407` can emit High `"No accounts filed for FY 2020-21."` in the same report as an Unplaced AOC-4 record belonging to FY 2020-21.
4. **S6 non-accounts-only year card contradicts itself:** For an FY with only a loan and no accounts (`LOAN-1415` on `FY 2014-15`), Timeline card text reads verbatim (`Timeline.tsx:224` + `:230`):
   `"FY 2014-15 ... No accounts filed for FY 2014-15. Shown as a gap, with no estimate. ... LOAN-1415 ₹1,00,00,000 (1.0 crore) loan registered with Axis Bank on 10 Aug 2014."`
   Saying `"Shown as a gap"` immediately above a ₹1 crore loan event is confusing, and because `detectMissingYears` only looks at interior gaps between *accounts* FYs (`fys.length < 2` / adjacent account FY pairs `issues.ts:367,372–375`) while `story.ts:66` `missingYears` lists all `status === 'missing'` rows, `summary.missingYears` and High missing-account issues can disagree on which years are missing.

#### `M-08` — `mixed-units` false positives on unit synonyms & post-correction units — Medium-Low `[CODE]`
- **Where:** `normalise.ts:210–211` only `.trim().toLowerCase()`s `unit` (`'lakh'` vs `'lakhs'`, `'crore'` vs `'crores'` stay distinct strings); `issues.ts:534–543` builds `units` from `accounts.map(f => f.unit)` (post-correction `unit` field, not immutable `declaredUnit`).
- **Actual:** A clean file using `'lakh'` on some filings and `'lakhs'` on others raises Low `"Accounts are filed in mixed units (lakh, lakhs)."`; unit-outlier correction replacing one filing's `unit` can also leave the set mixing corrected and uncorrected unit labels.

#### `M-09` — Unplaced card reason text & High-count semantics — Medium-Low `[SPEC-FLAW]` + `[CODE]`
- **Where:** `Issues.tsx:109–110` hardcodes `"Missing required fields (such as filing ID, valid date, or financial year)..."` for **every** `invalidRecords` entry — including records rejected for `unknown unit "pounds"`, negative revenue, or non-numeric revenue where ID, date, and FY are all present.
- Unplaced card (`Issues.tsx:100–102`) carries a red `High priority` pill and is folded into `High priority` chip count even though `invalidRecords` are not `Issue[]` objects (spec P2.3 design choice — acceptable if counts are consistent per `FIX-02`, just note the label is coarse when 50 records are grouped into 1 card vs 1 record).

#### `M-10` — Unit-outlier check blames healthy neighbours (3 High cards on S8A) — Medium `[SPEC-FLAW]` + `[CODE]`
- **Where:** Interior `suspected-unit` check `issues.ts:271–295` flags `B1` (correct suspect: `₹40.0 L` over 20× smaller than neighbours); endpoint guard `issues.ts:341–355` flags endpoints when `ratio >= OUTLIER_RATIO` against nearest sorted neighbour.
- **Verified result (`logic-final.json` `s8aIssues`):**
  - `suspected-unit-r0` (High): `"FY 2018-19 (B0) reports ₹1,000.0 L, which differs by over 20× from FY 2019-20 (₹40.0 L)."`
  - `suspected-unit-r1` (High): `"FY 2019-20 (B1) reports ₹40.0 L, over 20× smaller than neighbouring account years, with no unique unit fit."`
  - `suspected-unit-r2` (High): `"FY 2020-21 (B2) reports ₹1,100.0 L, which differs by over 20× from FY 2019-20 (₹40.0 L)."`
- `B0` (₹1,000 L) and `B2` (₹1,100 L) are healthy and agree with each other; they are flagged High solely because they differ from the **single outlier `B1`**. Should be 1 High issue on `B1` (with `B0`/`B2` quoted as reference neighbours).

### 3.3 Low / polish / presentation / accessibility / docs findings

#### `L-01` — Print brief self-containment & header/source details — Medium-Low (mixed provenance)
- **Print header & source note `[SPEC-DEV]` (`Summary.tsx:30–42`):**
  - `.print-only` header renders `FileSure Company Story — Client Brief` (`Summary.tsx:31`) — verified in PDF (uppercase via CSS). Spec `phase-3-polish-submit.md:133` explicitly required `"FileSure Company Story — Client Brief · <date>"` — **`<date>` missing**.
  - Required source note `"Generated locally from uploaded JSON. Verify flagged figures against original MCA filings."` **missing** (`Generated locally` and `MCA filings` both `False` in extracted PDF text).
  - `Summary.tsx:40` `{story.note ?? fallbackNote}` lets `story.note` **replace** the `"not independently verified"` caution (`fallbackNote`) instead of appearing alongside it. On sample it prints the made-up note instead of the verification caution; on custom files any `note` string suppresses the verification disclaimer.
- **Dead paper references `[CODE]` + `[SPEC-FLAW]`:**
  - `App.tsx` `.print-only` line says `"Raw filing JSON omitted from print view; available via Download JSON."` — Download button is hidden in print (string is **verbatim from our spec line 133** → `[SPEC-FLAW]`; Gemini followed spec).
  - `Issues.tsx:107` says `"... and N more — full list under All filings as filed below"` when `invalidRecords.length > 30` (`MAX_INLINE_UNPLACED_IDS = 30`), but `RawList` is `no-print` → on paper IDs **31+ are never listed anywhere**, and reader is pointed to a nonexistent section. Same for `Issues.tsx:110` `"See \"All filings as filed\" below for details."`
- **Page-break CSS `[SPEC-FLAW]` (latent, sample clean):**
  - `index.css:57–60` has `section, .print-card { break-inside: avoid-page; }` — **copied verbatim from our spec code block `phase-3-polish-submit.md:124–126`** which contradicted spec prose line 135 (`<ol>` should break, avoid on individual cards not tall sections).
  - `Timeline.tsx:96` `<ol>` lacks `print-allow-break` (Issues `<ol>` has it at `Issues.tsx:135`).
  - **Measured reality on default sample:** PDF is 7 pages with per-page character counts `[1249, 997, 346, 1074, 669, 1580, 749]` — **no blank or near-blank pages**. So this is preventive CSS hygiene for large datasets, not a current blank-page bug on sample.

#### `L-02` — Invisible keyboard focus on file upload; weak textarea focus — Medium `[CODE]` (WCAG 2.4.7)
- **File input (`LoadData.tsx:79–115`, input at `:113` `sr-only`):**
  - Reached after **17 Tab presses** from top of page (keyboard operable — good).
  - Computed styles when focused: input is 1px clipped (`sr-only`) with UA 1px outline on a 1×1 box (invisible on screen); `<label>` `boxShadow: 'none'`, border `rgb(223, 229, 236)` identical focused and unfocused, `outlineWidth: '3px'` in both states but `outline-style: none` → **no visible focus indicator anywhere**.
  - Cause: `src/index.css:18–21` global `:focus-visible` rule lists `a`, `button`, `summary`, `textarea` — omits `input` — and `<label>` has no `focus-within` / `has-[:focus-visible]` styling.
- **Textarea (`LoadData.tsx:174`):** class `focus:outline-none` overrides global rule → computed `outlineColor: rgba(0, 0, 0, 0)`; only change is 1px border from `rgb(223, 229, 236)` (`#dfe5ec`) to `rgb(15, 107, 102)` (`#0f6b66`). Visible but weak — give keyboard focus a clear ring too.

#### `L-03` — P2.4 As-filed tooltip / label deviations & `FY 20-21` gap label — Medium-Low `[SPEC-DEV]` + `[SPEC-FLAW]` + `[CODE]`
- **Verified As-filed tooltip DOM text** (hover over FY 2023-24 bar in As-filed mode):
  ```
  FY 2023-24
  ₹8.9 L
  Filing S1239
  Corrected value: ₹891.0 L (see Corrected view)
  ```
- **Spec `P2.4` item 2 verbatim requirement:** `Tooltip in asFiled mode: show "As filed: ₹8.91 L (declared unit: ...)" plus "Corrected value: ₹891 L (see Corrected view)"` on corrected rows.
- **Deviations:**
  1. Missing `"As filed:"` prefix label and missing `(declared unit: ...)` (`view.ts:46–48` `asFiledComparisonNote` only builds `"Corrected value: ... (see Corrected view)"`).
  2. Main tooltip value `Charts.tsx:52` uses `formatLakh(point.value)` → `8.91` rounds to **`₹8.9 L`** (loses ₹1,000 of precision), while the chart footnote right below (`Charts.tsx:421`) correctly uses `formatLakhExact` and shows **`₹8.91 L`** — tooltip and footnote on the same chart show different precision for the same number.
  3. `correctionNote` (`view.ts:44`) also uses `formatLakh` → `"Filed as ₹8.9 L revenue / ₹0.77 L profit in \"lakhs\""` (`8.91`→`8.9`). Note: `S1239` declared `unit` is `"lakhs"` in fixture (so `"lakhs"` is correct; spec narrative loosely mentioned `"crores"` — that's a spec example slip, do not claim `"lakhs"` is wrong).
- **Missing P2.4 item 4 label:** Spec item 4 also required labelling that summary KPIs, table YoY % and data audit remain on corrected series. Banner `Charts.tsx:230–234` says only `"Unverified figures — converted from declared units without unit corrections."`, while table right below still shows row `2023-24 unit corrected  ₹891.0 L  ₹77.0 L  8.64%  39.7%` (`asFiled.tableRow2023_24` verified). Reader can reasonably think table matches the `₹8.9 L` bar.
- **`FY 20-21` gap footnote (`Charts.tsx:117` `y.fy.slice(2)` → `:411–416`):** renders `"FY 20-21: no accounts filed — shown as a gap, not zero, with no year-on-year change for the following year."` — inconsistent with `FY 2020-21` everywhere else (verified in DOM and PDF). Careful when fixing: `ReferenceLine` `x` at `Charts.tsx:285` uses `gapYears` against category axis labels — keep axis format for lines and use full `FY ${y.fy}` only in footnote text.

#### `L-04` — Shareholder progression misalignment & backwards FY ordering — Low-Medium (alignment `[CODE]`, order/labels `[SPEC-FLAW]`)
- **Sample renders:** `2 → 2 → 5` with labels `FY 16-17`, `FY 17-18`, `FY 22-23` (confirmed — not missing).
- **Alignment bug `[CODE]` (`Summary.tsx:214–226`):** number row wraps `→` and number together inside `<span>`s while FY row uses separate `<span>`s with `gap-x-2`. Measured horizontal centers (`cx`):
  - Sample: numbers `[801.2, 827.4, 863.6]` vs FY labels `[820.1, 876.2, 934.8]` → drift **18.9px / 48.8px / 71.2px**.
  - Custom row: drift **16.1px / 39.4px / 52.8px**.
  Numbers visibly float away from their year labels.
- **Backwards FY order `[SPEC-FLAW]` (`story.ts:217–230`):** sorted by `filed` (`a.filed.localeCompare(b.filed)`) with no FY dedupe, and labels use `s.fy.slice(2)` (`Summary.tsx:224`) — all prescribed by our P2.2 spec. With late-filed FY 2021-22 return (`filed 2023-10-15`, 12 shareholders) after FY 2022-23 return (`filed 2023-06-15`, 30 shareholders) and FY 2023-24 (45 shareholders), strip displays `30 → 12 → 45` labelled `FY 22-23 → FY 21-22 → FY 23-24`. Two returns for the same FY would repeat that FY column.

#### `L-05` — Loan & unit copy / alert polish — Low `[CODE]`
1. `Summary.tsx:279–281` conflict row renders verbatim: `"Registered 20 Jan 2020 (S1102) · Repaid 30 Jun 2019 (S1190)"` alongside red badge `"Date conflict — verify"` — asserts `"Repaid 30 Jun 2019"` even though date precedes registration and `README.md:58` explicitly says rule is `"do not claim when repaid"`.
2. `App.tsx:176` footer says `"All figures are shown in ₹ lakh. Nothing leaves your browser."` while loans/allotments use `formatInr` + `formatCroreIfLarge` (`₹1,00,00,000 (1.0 crore)` or `₹1.2 crore` in Summary loans). `README.md:3` repeats `"All figures are in ₹ lakh"`. (`Nothing leaves your browser` is true ✓.)
3. `Summary.tsx:301` footnote says `"Matched by lender name and exact amount in filing order..."` while `loans.ts:35` sorts by parsed `filed` date (`"in filing-date order"` is accurate).
4. `LoadData.tsx:74` alert always appends `"Your last good view is still on the page."` — verified sequence `[]` (empty state `"No filings found"`) then `{"filing":[]}`: h1 stays `"No filings found"` while alert claims last good view is still on page. Gate on whether current `story.hasFilings` is true.
5. Empty state (`!story.hasFilings`) shows `"Back to the sample"` (`App.tsx:160`) **and** `LoadData`'s `"Clean sample"` button (`invalidInputs` `backButtons: ["Back to the sample", "Clean sample", "Messy sample (unit + loan + gaps)"]`) — two buttons doing the same sample restore with different names on one screen (P1.2 line 63 intended a single reset button).

#### `L-06` — Mobile discoverability of custom JSON / upload tools — Low-Medium `[CODE]` (UX hierarchy)
- On sample at 360px width, `#load-heading` (`LoadData`) sits at **`y = 9,200 px`** out of **`9,868 px`** page height (~11.5 phone screens of scrolling). On realistic 5k phone page (`235,740 px` tall) it is even further down (or off the page when unplaced/raw sections grow).
- Sticky nav (`App.tsx:74–108`) hides all section links below `sm` (`hidden ... sm:inline-flex` around `:86–96`), leaving only brand and `Download JSON` on phone. There is no quick way on a phone to jump to `"Try your own filings"`.

#### `L-07` — Small a11y / interaction polish — Low `[CODE]`
1. Timeline issue badge links `Timeline.tsx:162` use `min-h-[44px] sm:min-h-[32px]` → **32px** on desktop. Passes WCAG 2.5.8 AA (24px), inconsistent with 44px chip standard elsewhere.
2. `handleRevealIssue` works well (resets filter `Note` → `All`, lands target `liTop: 80` below `navBottom: 69` via `Issues.tsx:144` `scroll-mt-20` — verified) — **but** adds no temporary highlight ring on target card, so user must scan card titles to identify which of 9 cards was clicked.
3. `computePerShareInr` (`view.ts:69–83`) rounds to whole rupees: `computePerShareInr(1000, 80)` = `13`, rendered as `(₹13 each)` (`view.ts:141`) instead of `₹12.50`.
4. `derived-fy-note` (`issues.ts:591`) `fy` set to `derivedAccounts[0].financialYear` — badge only on first derived-FY card even when multiple years are derived.

#### `L-08` — Test & README hygiene — Low-Medium `[CODE]` + `[QA-GAP]`
- `npm test` runs only **33 pure-logic tests** in `src/logic/logic.test.ts`; zero component, integration, accessibility, or print tests are committed/run by npm. Gemini's browser scripts live only in gitignored `tmp/verify-phase*.py`.
- `README.md` inaccuracies/placeholders:
  - `:3` `"All figures are in ₹ lakh"` (false for loans/allotments).
  - `:5–6` live-link and screenshot placeholders.
  - `:36–44` data-flow diagram omits `loans.ts` and says `React UI ... (display only; no calculations in components)` — while `Timeline.tsx:24` calls `pairLoans` and components format/derive display labels.
  - `:72` says `{}` → `"No filings found"` — **verified false**: `{}` returns error `"No \"filings\" list found in this JSON. Expected { \"company\": ..., \"filings\": [...] }."` and keeps previous story (`parse.ts:49–52`, `App.tsx` `handleLoad`; browser `invalidInputs.emptyObject` confirmed h1 stayed `Tarangini...`). (`[]`, `{"filings":[]}`, and whitespace *do* show `"No filings found"` per P1.2 spec `phase-1-core-fixes.md:59`.)
  - `:76` Known limits says `"Only revenue and profit are modelled"` — outdated since loans, allotments, director movements, and shareholder counts are modelled now.
  - P3.5 item 2 DOM-XSS verification note missing from README (`phase-3-polish-submit.md:186`) — test rename **was** done (`logic.test.ts:238`) and DOM XSS is genuinely safe (verified by both Gemini and us).

---

## 4. The seven role reviews

Each role gives its independent judgement, release blockers, and domain-specific insights, cross-referencing the deduplicated IDs in Section 3 so remediation is single-track.

### Role 1 — QA Lead / Test Engineer

**Overall:** *High confidence on the bundled sample; low confidence outside the exact fixtures Gemini chose. Verification asserted proxy metrics instead of user-visible outcomes.*

What I verified green:
- Build, lint, `tsc`, 33/33 unit tests; production preview serves and lazy charts mount with hatching on `S1239`.
- Zero console/page errors across sample, custom files, XSS payloads, malformed JSON, 1 MB boundary attempts, and three 5k stress datasets.
- Issues filter chips print correctly (`hidden print:block` on `<li>`s and Unplaced block), so `High priority` / `Check` filtering on screen never drops issues from printed PDF (`u1FilterWithUnplaced` verified `BAD-UNPLACED-XYZ` present in PDF).
- Cross-component reveal from Timeline badge to Issues card works (`Note` filter resets to `All`, target lands below sticky nav at `liTop: 80`).

Where QA fails:
1. **Print under Timeline filter (`H-03`):** Release blocker. Repro JSON in Section 3.1 (`ACC-A`, `LOAN-1920`, `ACC-B`) → click `Accounts only` → Save as PDF. Non-account FY 2019-20 content missing from PDF. Root cause is structural: `Issues` was made print-safe with `hidden print:block`, `Timeline` was left conditional/unmounted filtering without `beforeprint` reset. Add PDF text assertions for both Timeline filters (`Accounts only`, `Loans & Governance`) and all four Issues filters.
2. **Stress assertions tested the wrong strings and one degenerate fixture (`H-04`):**
   - Gemini measured `MAX_UNPLACED_P` (Unplaced `<p>`, capped at 30 IDs by `Issues.tsx:48`) and total DOM on a fixture that produced `totalEls = 249` — trivially `< 5,000` because almost nothing rendered outside 2 giant issue cards.
   - It never checked `max(issue.message.length)`. Checking that single invariant would immediately have caught the **16,461-char** `conflict-2023-24` `<p>`.
   - On realistic 5k and many-units 1.5k, both `<5,000` DOM and `<60,000px` page height fail by ~2.5×.
   - Also note the internal spec conflict between P3.1 `<5,000` DOM and P3.3 mount-all-`<li>`s: resolve architecturally by **grouping validation issues by field/reason category** rather than by exact message containing raw bad values (`FIX-04`). When 1,500 filings fail unit validation, a human wants **one** grouped issue card ("1,500 filings have an unrecognised unit...") with `filingIds` containing all 1,500 IDs — not 1,500 cards.
3. **Edge-domain regression tests absent from `npm test` (`L-08`):** 33 tests pass, but they don't cover S8A neighbour blame / growth sentence on suspect data, ≥2 invalid count consistency, S4 late-filed annual return, identical-figures-different-date accounts (`A1`/`A2`), `"Loan not paid"` classification, numeric strings on loans/returns, or message length bounds. Add Vitest tests for each (Section 7 gives exact assertions), and commit a Playwright check into `scripts/` that runs in repo rather than gitignored `tmp/`.
4. **Copy/state-machine edge (`L-05`):** After `[]` → `"No filings found"`, submitting `{"filing":[]}` shows alert claiming `"Your last good view is still on the page."` while page shows `"No filings found"`. Add test for alert text conditioned on `story.hasFilings`.

### Role 2 — Senior Software Engineer

**Overall:** *Good functional core and clean module boundaries on paper, but derived state is recomputed in too many places and domain collections lack bounded cardinality invariants.*

Engineering review beyond QA's findings:
- **Single source of truth for counts (`H-06`):** Today `story.ts:141–142` computes counts one way, `Issues.tsx:31–36` another way, and `Issues.tsx:46` `visibleTotal` a third way. Extract pure `computeIssueCounts(issues, invalidRecords)` in `view.ts` (or `story.ts` exported helper) returning `{ all, high, check, note }` using card-count semantics (`+ (invalidRecords.length > 0 ? 1 : 0)`), consume it in both `story` and `Issues.tsx`, and assert in tests that `story.summary.highIssueCount` equals the High chip count and `high + check + note === all`. Update P1.5 test (`logic.test.ts:329`) and spec P1.5 wording to the card-count convention (it matches what users literally count on screen).
- **Single derivation for loans (`M-03`):** `Timeline.tsx:24` runs `pairLoans(story.events)` unmemoized in render; `story.ts` separately runs `summarizeLoans`. These can drift the moment someone passes a different filter into one. Compute loan pairs once inside `buildStoryFromPayload` and expose `loanByUid: Map<string, ...>` (or plain serializable lookup object on `Story` — keep `Story` serializable-friendly or expose helper selector `getLoanStatusForFiling(story.loans, uid)`). At minimum wrap in `useMemo` and derive both Summary and Timeline from `story.loans`.
- **Immutable declared inputs vs resolved fields (`M-08`):** `issues.ts:534` reads `f.unit` *after* `resolveAccountsByFy`/unit-outlier logic changed `unit` on corrected filings. Add immutable `declaredUnit` (canonicalized key) and `declaredUnitRaw` on `NormalisedFiling` (`normalise.ts:237–257` — note `fields: raw` at `:256` already keeps raw values, which is good, but `unit` itself is overwritten). `mixed-units` must inspect canonical `declaredUnit`.
- **Cardinal `Issue.fy` vs multi-year issues (`M-02`, `M-07`, `L-07`):** `Issue` models one `fy`, while many issues span multiple years (missing range `issues.ts:414–419`, >10y gap `issues.ts:378–388`, `loan-orphan-repayment`, `date-formats`, `derived-fy-note`). Introduce optional `fyList?: string[]` on `Issue` and derive each `YearRow.issueIds` as issues where `issue.fy === row.fy || issue.fyList?.includes(row.fy)` (and ensure `Issue.fy` itself is an anchor year that **exists** in `story.years` for scroll reveal — fall back to nearest adjacent present FY if span is omitted from rows, or render compact gap-span cards on Timeline).
- **Text/data separation (`H-04`):** `Issue` already separates `message: string` from `filingIds: string[]`, and `Issues.tsx` renders `filingIds` as bounded chips (15 + `+ N more`). The bug is duplicating unbounded `filingIds` *inside* `message` (`issues.ts:179,471,553,593`). Write a small `formatIdSample(ids: string[], limit = 10): string` helper returning `"A, B, ... and 2,490 more"` (already used in validation grouping — reuse the pattern everywhere!) and enforce a unit-test invariant `issues.every(i => i.message.length <= 600)`.
- **Precision & numeric helpers (`L-07`, `M-04`):**
  - `computePerShareInr` (`view.ts:69–83`) uses whole-rupee rounding; round to 2 decimals (`Math.round(v * 100) / 100`) so `₹12.50` doesn't become `₹13`.
  - For non-accounts descriptive numbers (`amount_inr`, `raised_inr`, `capital_inr`, `shares`, `shareholders`), add `readOptionalNumeric(v)` accepting finite numbers or non-empty numeric strings (`Number.isFinite(Number(v))` with `v.trim() !== ''`), keeping accounts `revenue`/`profit` strict `number` per P1 rules/tests. Emit one Low data-hygiene note when string numbers were coerced so nothing happens silently.

### Role 3 — Frontend Developer (React, CSS, Accessibility, Print)

**Overall:** *Solid chip semantics, touch-target sizing on filter bars, and working anchor reveal. File-upload keyboard focus and filter-to-print boundary are the two real frontend defects.*

Verified working in real browser + compiled CSS:
- `aria-pressed` and `role="group"` with `aria-label` on both filter bars (`Issues.tsx:64–79`, Timeline group); measured chip height **44px** on desktop and 360px mobile.
- Labels match card badges (`High priority` / `Check` / `Note` — spec P2.3 rule 1 satisfied).
- Off-page/off-filter issue cards print (`Issues.tsx:144` `hidden print:block`) and pagination buttons are `no-print` (spec P3.3 line 134 satisfied).
- Timeline chip bar hidden in print (`no-print` — `'Accounts only'` absent from PDF text; `'High priority'` occurrences in PDF are only card badges, which is expected).
- `scroll-mt-20` (`Issues.tsx:144`) places revealed card at `liTop: 80px`, cleanly below sticky nav (`navBottom: 69px`).
- Hatching and `"Unit corrected"` legend swatch properly mode-aware (`Charts.tsx:118–121,170–181`) — no phantom hatch swatch in As-filed mode.
- Mobile horizontal containment excellent: 0 non-table elements past 360px/320px viewport; table scrolls inside its own `overflow-x-auto` container.

Frontend fixes with exact implementation notes:
1. **`H-03` — CSS print visibility on Timeline year `<li>`s, not unmounting:**
   In `Timeline.tsx`, map over `story.years` (or precomputed `allYearsView`) rather than `visibleYears`, compute `const inFilter = visibleSet.has(row.fy)` per row, and put `inFilter ? '' : 'hidden print:block'` on the year `<li>` (alongside existing classes). This makes Ctrl+P, browser menu Print, `beforeprint`, and Playwright `page.pdf()` **all** print complete timeline without depending on event timing — strictly safer than resetting React state in `beforeprint`. Also add `print-allow-break` to Timeline `<ol>` (`Timeline.tsx:96`) to match `Issues.tsx:135`, and scope `index.css:59` `avoid-page` off bare `section` onto cards/wrappers.
2. **`L-01` — Print header & self-contained paper text:**
   - `Summary.tsx:31`: `"FileSure Company Story — Client Brief · {generatedDateLabel}"` where `generatedDateLabel` is computed once per story load (`new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })`).
   - `Summary.tsx:39–42`: render source note `"Generated locally from uploaded JSON. Verify flagged figures against original MCA filings."` **unconditionally** on print (and fine on screen too), and render `story.note` in addition (never `??` replacing fallback caution).
   - `App.tsx` print-only note: change to `"Raw filing JSON omitted from print view."` (remove `"available via Download JSON"` — button doesn't exist on paper).
   - `Issues.tsx:106–110`: keep screen inline list at 30 IDs, but render an extra `<p className="hidden print:block ...">` with all `invalidRecords` IDs when `unplacedExtra > 0` (or compact print-only list of `id — primary reason` — even better for a CA reading paper!), and remove `"under All filings as filed below"` from print-visible text. Replace hardcoded `"Missing required fields..."` with real summarized reasons from `invalidRecords`.
3. **`L-02` — Keyboard focus styling:**
   - On `<label>` at `LoadData.tsx:79`: add `focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2 focus-within:border-accent` (or `has-[:focus-visible]:...` if Tailwind version supports `has-` — check Tailwind version in `package.json`; `focus-within:` is supported in all modern Tailwind versions and simpler).
   - In `src/index.css:18–21`: add `input:focus-visible,` to selector list.
   - On `<textarea>` at `LoadData.tsx:174`: remove `focus:outline-none` so `index.css:21` (`outline: 3px solid ...` — check exact declaration) applies on `:focus-visible`, or replace with `focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2`.
4. **`L-04` — Shareholder alignment via shared grid tracks:**
   Don't use two separate flex rows whose child widths differ by `→` glyphs. Use one `<div className="grid ...">` where each logical column is a `<div className="flex flex-col items-center">` containing number and FY label stacked vertically (or `grid-template-columns: repeat(n, auto)` with arrow separators rendered *between* grid columns in their own narrow tracks). Stacked flex column pairs `<div className="flex items-start gap-1"><div className="flex flex-col items-center"><span>{n}</span><span>FY {fy}</span></div><span className="pt-1">→</span></div>` guarantees number and FY center within 2px — test with `getBoundingClientRect()` (`|Δcx| <= 3`) at 360px and 1280px.
5. **`L-03` — Tooltip precision & label (careful with Recharts context):**
   - `view.ts:44` `correctionNote`: use `formatLakhExact` instead of `formatLakh` so `₹8.91 L` isn't rounded to `₹8.9 L`. Check `logic.test.ts` P2.4 test (`:469`) before changing — if it asserts `₹8.9 L`, update it intentionally and note why (spec example demands `₹8.91 L`).
   - `view.ts:46–48` `asFiledComparisonNote`: include both required strings (`As filed: ₹8.91 L (declared unit: lakhs)` and `Corrected value: ₹891.0 L (see Corrected view)`).
   - `Charts.tsx:52` `formatLakh(point.value)` in tooltip rounds main bar value too — pass `activeMode` into `ChartTooltip` (or pre-format a `displayValueLabel` on `point` inside `chartSeriesPoints`, which is cleaner and keeps formatting in view layer!) and use `formatLakhExact` when `activeMode === 'asFiled'`.
   - `Charts.tsx:230–234` banner append: `"Summary KPIs, table values and YoY %, and the data audit remain based on corrected figures."`
   - `Charts.tsx:117` keep `gapYears` in axis-label format for `ReferenceLine` `x` (`:285`), and compute a separate `gapFootnoteLabels = visible.filter(y => y.status === 'missing').map(y => 'FY ' + y.fy)` for footnote text at `:413` so it reads `FY 2020-21`.
6. **`L-06` — Mobile `"Load JSON"` shortcut in sticky nav:**
   Add `<a href="#load-data" className="... min-h-[44px] ...">Load JSON</a>` in `App.tsx` nav (`:74–108`) visible on mobile (compact label `Load` on `<380px` if needed), give LoadData `<section>` `id="load-data" className="... scroll-mt-20"` (`LoadData.tsx:57`). Verify clicking at 360px lands LoadData heading below sticky bar.
7. **`L-07` — Target highlight & 44px badges:**
   Track `highlightedIssueId` in `App.tsx` on `handleRevealIssue` (clear after ~2.5s with `setTimeout`, cleaned up on unmount), pass to `Issues` to apply `ring-2 ring-accent ring-offset-2` on target `<li>` (`Issues.tsx:144`). Drop `sm:min-h-[32px]` on Timeline badge anchors (`Timeline.tsx:162`) so desktop badges stay 44px. Use `Math.round(v*100)/100` in `computePerShareInr`.

### Role 4 — System Designer / Software Architect

**Overall:** *Right topology for a static privacy-preserving financial brief. The weak seam is derived-view contract consistency: multiple modules compute overlapping summaries with different span and counting rules.*

What is architecturally sound (highlight in video):
- Pure deterministic domain core in `src/logic/` with no React/DOM dependencies; single `Story` aggregate built by `buildStoryFromPayload`; components consume selectors/formatters. Testable in Node without a DOM — proven by 33 fast tests.
- Strict input boundary (`parse.ts:3,8–61`): 1 MB byte cap (`TextEncoder` byte length — correct for UTF-8, not `string.length` which undercounts multi-byte characters — nice detail!), BOM strip, whitespace/empty-list handling, shape discrimination, helpful typo suggestion for `"filing"` vs `"filings"`, and keeping last valid `story` on parse failure.
- Code splitting via lazy `Charts` + `<Suspense>` + `onReady` gating Print button so charts are present before PDF generation.
- Raw download fidelity: serializes original raw text rather than round-tripping mutated domain objects; `src/data/filings.json` never edited.

Architectural seam issues to resolve:
1. **Derived contract drift across modules:**
   - Counts: `story.ts` vs `Issues.tsx` (`H-06`).
   - Missing years: `story.ts:66` `missingYears` (`status === 'missing'`) vs `issues.ts:364` `detectMissingYears` (interior gaps of *accounts only*, splitting >10y runs) vs `buildOrderedFys` (`story.ts:40` inserts placeholder rows only up to `gap <= 10`) vs `Charts.tsx:117` (`visible` missing rows). **Four different definitions of "missing year"** — no wonder `M-07` happens. Fix by computing a single canonical `YearGapModel` once in `story.ts` (`{ missingFysInSpan, omittedSpans: { from, to, count }[], unplacedAccountFys }`) and deriving `summary.missingYears`, `YearRow` placeholders, chart gap markers/footnotes, and missing-account issues all from that one model.
   - YoY adjacency bug: `story.ts:303` checks consecutive *array* entries in `years` rather than **calendar-adjacent FYs** (`fyStart(cur) - fyStart(prev) === 1`), producing `yoy = 100` across omitted >10y gaps. One guard (`fyStart(cur.fy) - fyStart(prev.fy) === 1`) fixes phantom growth across chasms.
2. **Print architecture rule (write into README/tests):**
   "On-screen filters hide content visually (`hidden print:block`), they do not remove client-brief data from the document tree." Currently `Issues` follows this contract and `Timeline` violates it (`H-03`). Codify as a single pattern (a `<PrintSafeList>` wrapper or consistent `hidden print:block` convention on `<li>`s) so future filters never regress print. Where state-based unmount is kept (e.g., `<details>` closed content for performance), explicitly distinguish *interactive detail disclosure* from *category filtering*.
3. **Scale envelope — bound UI collections, group domain alerts (`H-04`):**
   - Page budgets (`<5,000` DOM, `<60,000px` height) must be backed by component-level render caps: Summary loans `slice(0, 20)` + summary count link; Timeline events per year capped on initial render (e.g., 25) with `"Show all N"` state toggle that **only renders extra `<li>`s in React when expanded**.
   - **Critical pitfall to avoid:** Do **not** implement overflow using `<details>` with all `<li>`s pre-rendered inside closed `<details>`. P3.1 spec (`phase-3-polish-submit.md:61`) explicitly asserts `<li>` inside closed `<details>` === `0` (because HTML `<details>` content is still in the DOM!). Use React state (`{expanded ? fullList : previewList}`) so collapsed items are not mounted.
   - Validation grouping: group by `(field, errorCategory)` rather than full error string embedding raw values (`unknown unit "weird-unit-0"` vs `unknown unit "weird-unit-1"`). Include up to 3 example bad values in message (`e.g. "pounds", "foo", "bar"`) and put all offending IDs in `filingIds`. This turns 1,500 pathological unit strings into **1** grouped issue card without losing a single filing reference — keeps mount-all print compatible with `<5,000` DOM!
   - For `Issues` print-all with pagination: keep `Issues.tsx` current approach (all `<li>`s mounted with `hidden print:block`) **after** grouping reduces issue count to realistic bounds (tens of issues, not 1,500). Document this bound in spec.

### Role 5 — Enterprise Data Analyst / Data Quality Analyst

**Overall:** *Unit conversion and sample dedupe/revision logic are thoughtful, but unresolved anomalies leak into headline aggregates and several false data-quality alerts dilute signal.*

1. **Aggregate integrity under uncertainty (`H-05`, `M-10`):**
   - The pipeline correctly refuses to auto-correct ambiguous interior outlier `B1` (`40` between `1000` and `1100` — dividing by 100 gives `0.4` vs neighbors `1000/1100` or multiplying? No unit scale factor makes `40` land consistently with both `1000` and `1100` — `x100` gives `4,000` which is ~3.8× off `1,050`, and neither crore nor lakh matches cleanly → warn-only `suspected-unit`). Good restraint!
   - The failure is twofold: (a) it then flags `B0` and `B2` too (`M-10`), turning 1 ambiguous observation into 3 High alarms; (b) it computes and broadcasts `+2650.0%` and `-96.0%` YoY in the headline (`H-05`) as if verified. Rule for financial analytics: **suppress or explicitly annotate any derived ratio touching warn-only `suspected-unit` values**, and exclude suspect pairs from growth-superlative sentences (`"revenue jumped X%..."`). Keep `yoyRevenuePct` displayed in the table only with an explicit `"unverified unit"` marker or `"—"` while warning exists.
2. **Exact provenance in As-filed view (`L-03`):** When an analyst switches to As-filed to inspect what was literally filed, showing `₹8.9 L` for `8.91` loses precision at the exact moment precision matters, and omitting `(declared unit: ...)` hides the crucial piece of metadata (`lakhs` vs `crores`) needed to understand *why* unit correction triggered. Fix `view.ts:44–48` and tooltip formatter to show exact declared unit and 2-decimal value.
3. **Signal-to-noise in alerts (`M-06`, `M-08`):**
   - `lakh` vs `lakhs` is not a mixed-unit problem — canonicalize unit tokens before comparing.
   - Two accounts filings with identical `revenue`/`profit` but different IDs and filing dates (`A1`/`A2`) are not a High numeric conflict — flagging them High next to genuine numeric conflicts trains users to ignore High badges (alarm fatigue).
4. **Silent field coercion vs silent field dropping (`M-04`):** Silently dropping `"amount_inr": "5000000"` from an otherwise valid loan record is worse than rejecting it — user never knows data went missing. Either parse numeric strings explicitly (with a Low note `"Numeric text fields read as numbers"`) or flag a clear validation message. Silent omission is the one unacceptable behavior.
5. **Entity resolution & partial events (`M-03`):** Lender matching by exact normalized string and exact principal amount is a reasonable *conservative* baseline (better than falsely merging different loans), **but**:
   - Normalize legal suffixes (`limited`, `ltd`, `pvt`, `private`, punctuation `.` / `,`) in `normalizeLender` so `"HDFC Bank Ltd."` matches `"HDFC Bank Limited"`.
   - For partial repayments (`rep.amount < loan.amount` from same normalized lender after registration): instead of leaving loan fully Open and marking repayment "orphan", support a `partially-repaid` status (or keep Open with `amountRepaidSoFar` and mark repayment as `"partial repayment of larger charge"` rather than `"no matching registration"`), and clearly document any conservative limits in README.

### Role 6 — Chartered Accountant (CA) / Company Law Domain Reviewer

**Overall:** *Losses, part-year incorporation, revisions, and non-estimated gaps are handled with real CA discipline. Annual-return FY handling and loan date-conflict wording must be fixed before showing this to a finance professional.*

Domain practices this app gets right (worth highlighting):
- Loss years (`FY 2016-17`, `FY 2019-20`) are visualized in red as business outcomes, **not** flagged as data errors (`README.md:62`, unit tests, DOM verified).
- Part-year incorporation FY (`FY 2016-17`) is labelled part-year (`partYear` context at `Timeline.tsx:106`) and not treated as a normal full-year base.
- `FY 2020-21` accounts gap is shown as a gap with **no estimate** and **no YoY for the following year** (`FY 2021-22` YoY suppressed — `logic.test.ts:97` passes). Not interpolating missing statutory accounts is exactly right.
- Revised filing `S1171` supersedes `S1166` and quantifies change; duplicate `S1081` counted once in story but retained in raw list.
- `S1239` unit correction requires unit-scale fit (20× ratio + single unit fit) and explicitly does **not** use profit margin to justify the correction (`logic.test.ts:156` passes), discloses filed vs corrected values, and marks bars with hatching.
- Client-side-only reading of uploaded financials (`LoadData.tsx:66`) protects client confidentiality — genuinely valuable for CA practice.

CA domain blockers/concerns:
1. **`M-01` — Annual return FY & statutory coverage (MGT-7 / Annual Return):**
   An annual return for FY 2016-17 is routinely filed *after* 31 March 2017 (within 60 days of AGM, sometimes later with additional fees). Deriving a missing `financial_year` on an annual return from `filed` via April–March FY (`normalise.ts:190` `deriveFinancialYear('2017-11-26')` → `2017-18`) puts an FY 2016-17 compliance artifact into FY 2017-18 — and `issues.ts:581` then asserts `"none for FY 2016-17"`.
   - Never assert statutory non-existence (`"none for FY ..."`) of a form based on a **guessed** FY. Coverage checks must distinguish explicitly stated FYs from derived-FY placements, or say `"FY not stated on S1015 (filed 26 Nov 2017); not counted against any specific FY's coverage"`.
   - Display `(FY derived from filing date — verify)` directly on the Timeline annual-return description (`view.ts:155`) and accounts description (`view.ts:159`) whenever `filing.fyDerived` is true, since `RawList` `(derived)` tag is hidden in print.
2. **`L-05` — Loan repayment conflict wording (`README.md:58` violated by UI):**
   README states rule #7: `"Keep dates as filed, flag conflict, do not claim when repaid"`. Yet `Summary.tsx:281` prints `"Registered 20 Jan 2020 (S1102) · Repaid 30 Jun 2019 (S1190)"` next to `Date conflict — verify`. Writing `"Repaid 30 Jun 2019"` claims repayment occurred on a date 7 months before the charge was registered. Change to `"repayment form dated 30 Jun 2019 (S1190)"` — factual about the form's date without asserting the economic event date.
3. **`M-02` / `M-03` — Charge completeness & partial satisfaction:**
   - Repayments with no matching CHG-1 on file are a completeness red flag (possible missing charge registrations or off-book borrowing). One Medium issue on the first orphan's FY, with plain repayment sentences on other FY cards, is too quiet (`M-02`). Attach doubt marker to every unmatched repayment on Timeline and surface issue on each affected FY.
   - Instalment/partial satisfaction of charges via multiple CHG-4s is standard Indian corporate banking practice (`M-03`). Exact-amount matching treats full eventual repayment as `Open` loan + multiple orphan repayments. Until partial matching is implemented, state this explicitly in `Known limits` of README and phrase orphan handling text as `"may be a partial repayment, a different charge amount, or a lender-name variation — verify against CHG register"` rather than implying data is wrong.
4. **`L-04` — Shareholder progression series:**
   Shareholder count on MGT-7 is as-at FY-end. A time series of shareholder counts must be ordered by **financial year chronology** (`FY 2021-22 → FY 2022-23 → FY 2023-24`), deduplicated per FY (using latest filed return for that FY), not sorted by `filed` date (`story.ts:225`). Our P2.2 spec caused the `filed` sort — fix spec and code so a late-filed prior-year return doesn't show `30 → 12 → 45` backwards.

### Role 7 — Business Owner / Founder (Non-Accountant Executive User)

**Overall:** *On the built-in company I get the story in under a minute and trust it. When I test my accountant's file on my phone or print a brief after filtering, confusing things happen that make me doubt the tool.*

Walk-through as a founder:
1. **First 60 seconds on laptop (strong):**
   Plain-English four-sentence summary, clear revenue/profit story, hatched corrected bar explained in plain words, capital strip, loan status summary, and issues written as `"What we found, which filings it affects, and how we handled it"` instead of cryptic error codes. Preset buttons (`Clean sample`, `Messy sample`) make trying the tool effortless. JSON download works.
2. **Moment of lost trust — top of page vs bottom of page (`H-05`, `M-06`, `M-07`, `M-09`):**
   - Summary cheers `"revenue jumped 2650.0%"` while red High cards below say figures differ by >20×.
   - Two filings with the exact same revenue and profit get a red `"different accounts filings"` High warning.
   - Red `"No accounts filed for FY X"` sits next to an Unplaced card that *is* my AOC-4 for FY X — and Unplaced says `"Missing required fields"` even when I only typed a weird unit name.
   Founders don't read code; they read whether the page agrees with itself. Fixing these contradictions matters more for perceived quality than adding another chart.
3. **Trying my own file on my phone (`L-06`, `L-02`):**
   Page fits my phone screen without side-scrolling (great!), but to find where to upload/paste JSON I have to thumb-scroll **past everything** — 9,200px down on the sample — and the sticky bar at top offers no `"Load"` link on mobile. Also tabbing with a keyboard onto the file chooser shows no highlight ring, making me think my keyboard stopped working.
4. **Printing a brief for my board or lender (`H-03`, `L-01`, `H-04`):**
   I filter timeline to `Accounts only` to make it tidy, hit `Print / Save PDF` — and non-account entries are silently missing from the PDF, there is **no date** on the printed brief, and a note tells me to look `"below"` for a full list that isn't printed. On big messy uploads I could also get pages filled with thousands of filing IDs in one paragraph. A board/client brief must be dated, complete, and concise.

---

## 5. Where our own steering specs caused bugs (`[SPEC-FLAW]` — own these in video/README)

This section is **important for your 35-point AI-steering score**. Reviewers reading `ai-chats/` want to see whether you blindly accepted AI output or audited and corrected it. Our phase specs (`tmp/phase-1-core-fixes.md`, `tmp/phase-2-features.md`, `tmp/phase-3-polish-submit.md`) were detailed and high-craft overall, but contained specific contradictions and fragile domain prescriptions. Gemini implemented many of them **exactly as written**. Do not blame Gemini for items below — fix spec rule + code together and show this loop in your video.

1. **Count contradiction (P1.5 vs P2.3) → `H-06`:**
   - P1.5 prescribed `issueCount = issues.length + invalidCount` and `highIssueCount = highIssues.length + invalidCount` (`story.ts:141–142`), locked by test `logic.test.ts:329`.
   - P2.3 line 95 repeated `highIssues.length + invalidRecords.length`, then lines **98–102 in the same section** prescribed `issues.length + (invalidRecords.length > 0 ? 1 : 0)` with `"Sum of High + Check + Note equals All"`.
   - Gemini put rule 3 in `Issues.tsx` and kept P1.5 in `story.ts`. Two valid instructions in our own specs produced two disagreeing numbers.
2. **Self-contradictory sentence inside P2.3 rule 2 (`phase-2-features.md:96`):**
   - Literal line: *"`Check` and `Note` chips hide the unplaced card. State this in a tiny line or keep intuitive ... **Do NOT hide unplaced records under `Check` or `Note`.**"* — says hide, then says do NOT hide, in consecutive sentences.
   - Gemini resolved it as `hidden print:block` (`Issues.tsx:45,96`): hidden on screen under Check/Note, printed in PDF (verified in PDF). That is a sensible reconciliation.
3. **`paid` substring in classifier (`normalise.ts:16`) → `M-05`:**
   - P1.3's repayment matching included `paid` (without word boundary or negation guard), producing `"Loan not paid"` / `"unpaid"` → `loan-repaid`.
4. **Exact lender+amount FIFO + future lookahead (`phase-1-core-fixes.md` P1.6, lines `258–262`) → `M-03`:**
   - Spec explicitly prescribed grouping by normalized lender + exact amount, open-queue FIFO, and looking ahead to a future unmatched registration when no open registration exists (`loans.ts:70,84`). Exact-amount partial-repayment brittleness comes from this prescription.
5. **Shareholder trail sorted by `filed` with `slice(2)` labels (`phase-2-features.md` P2.2) → `L-04` ordering/labels:**
   - Spec instructed sort by parsed `filed` date and short `FY 20-21` labels, without deduping by FY — ignoring late-filed annual returns. Alignment drift (`L-04` centers) is Gemini's CSS `[CODE]` bug, not spec's.
6. **Non-accounts missing FY via `deriveFinancialYear` (`phase-1-core-fixes.md` P1.4) → `M-01` FY placement:**
   - Prescribed April–March filing-date FY for non-accounts (`normalise.ts:190`), which misplaces post-March annual returns. The false `"none for FY 2016-17"` message (`issues.ts:581`) and missing derived-FY label in `view.ts` are additional code-level gaps on top.
7. **Symmetric endpoint ratio check (`phase-3-polish-submit.md` P3.2, lines `75–76` onward) → `M-10`:**
   - Endpoint rule flags any endpoint >20× from its nearest neighbour (`issues.ts:348`), so healthy endpoints on either side of one interior outlier each trip the rule against that outlier.
8. **P3.3 CSS snippet vs P3.3 prose & Download-JSON note (`phase-3-polish-submit.md:124–126,133` vs `:135`) → `L-01` partial:**
   - Spec code block literally gave `section, .print-card { break-inside: avoid-page; }` (`index.css:59` copied verbatim) while prose line 135 said `<ol>` must break and avoid applies to individual cards.
   - Spec line 133 literally prescribed print-only string `"Raw filing JSON omitted from print view; available via Download JSON."` — Gemini copied it verbatim (`[SPEC-FLAW]`, not a Gemini copy bug). The missing `<date>` and missing MCA source note from that **same** line 133, however, are `[SPEC-DEV]` (see Section 8.1).
9. **P2.4 `₹8.91` example vs `formatLakh` helper (`L-03` rounding part):**
   - Spec example demanded `"As filed: ₹8.91 L (declared unit: ...)"` while app's `formatLakh` convention rounds to 1 decimal (`₹8.9 L`) and `view.ts:44` already used `formatLakh` for `correctionNote`. Spec didn't state to switch helpers. Missing `"As filed:"` text, declared unit, and KPI/table-corrected label remain `[SPEC-DEV]`.
10. **P1.2 whitespace → `"No filings found"` & duplicate reset button (`parse.ts:9–10`, `L-05`):**
    - `phase-1-core-fixes.md:59` explicitly specified empty/whitespace text returns `{ payload: { filings: [] }, errors: [] }` → `"No filings found"` screen. So whitespace clearing the current company with no alert is **spec-prescribed**, not a bug Gemini invented. Similarly line 63 asked for a single Back button while leaving `Clean sample` / `Messy sample` presets visible → two identically-acting reset buttons.
11. **P3.1 mount-all print vs `<5,000` DOM & narrow fixture (`H-04` spec tension):**
    - Spec P3.1 set `<5,000` DOM and `<60,000px` height without bounding Summary loan rows, Timeline per-year event lists, or `issue.message` lengths, and P3.3 line 134 required keeping all issue `<li>`s mounted. Spec stress example (`phase-3-polish-submit.md:21`) also suggested ~half-invalid 5k shape that collapses into very few grouped issues.

---

## 6. `ai-chats/` audit — brief compliance & exact export plan (`H-01`)

### What the brief requires (verbatim from `tmp/project-reqs`)

- *"Your full AI chats. Every conversation you had with AI for this task, unedited."*
- *"Open the file and check it shows your own messages in full. Don't ask the AI to write out the chat for you: that is a rewrite."*
- *"We need Markdown, not PDF or screenshots."*
- For editor tools (OpenCode, Claude Code, Cursor, etc.): *"export the chat history into that same folder."*
- Hard gate: *"Without the AI chats and the video, the project is not reviewed."*

*(Per your instruction, this review intentionally does not check or report share URLs or link accessibility.)*

### Current folder contents — verified

| Path | What is actually inside | Meets `.md` full unedited chat rule? |
|---|---|---|
| `ai-chats/README.md` | Honest index, but with visible placeholders (`Prompt saved *(add full chat export + share link)*`, `Prompt saved *(export full session transcript as .md)*`) | Placeholders must be replaced once exports are added. Honesty is a plus — never fabricate to fill cells |
| `01-research/01-initial-research-prompt.md` (1,472 B), `02-research-and-execution-prompt.md` (5,551 B) | Prompt text only — no replies, no turns | **No** |
| `01-research/reports/` | `01-deepseek...md` (report `.md`); PDFs `02-perplexity-research-report.pdf` (1,035,766 B), `FileSure Company Story — Research Report.pdf` (1,035,766 B, different MD5 — not byte-identical, same byte size), `03-chatgpt-research-report.pdf`, `04-gemini...pdf` | **No** for PDFs (brief wants Markdown chats with your messages, not report PDFs). Clean up the two same-size PDFs once `.md` chats exist |
| `02-build/00-planning-prompt.md`, `01-build-prompt.md` | Prompt text only | **No** for the Claude conversations |
| `02-build/plan/*` | Claude's extracted plan output | Keep as supporting artifacts if useful, but not a substitute for chat transcript |
| `02-build/02-opencode-build-session.md` (727 KB) + `.json` (1.49 MB) | Full exported OpenCode session (180 messages, 4 typed user prompts) + raw JSON | **Yes — gold-standard pattern. Copy this approach for other OpenCode sessions** |
| `03-qa/01-qa-prompt.md` (1,189 B) | Prompt only; mentions `"ci-test both (backend and frontend)"` (this app has no backend — leftover phrasing from another project) and restricts reading other folders | **No** — no Gemini QA/fix session transcript |

### Conversations to export (in priority order)

1. **Gemini Phase 1–3 implementation & QA conversations (highest priority):**
   Most code on `improvements` was written by Gemini, yet **zero** Gemini chat transcripts exist in `ai-chats/`. A reviewer reading `ai-chats/` literally cannot see how you prompted Gemini to build P1.1–P3.5 or how it reported results.
   - Export each Gemini conversation directly from the chat UI / browser (copy the full conversation thread or save page / print-to-text / use a deterministic DOM→Markdown extraction that preserves **every user message and AI reply verbatim**).
   - Verify each `.md` file yourself by opening it and searching for your own follow-up corrections mid-conversation — not just the first prompt. (This is the exact check the brief describes.)
2. **This OpenCode planning/steering/review session** — ID `ses_d38880d16ffe4t8K0J7kwiL6BC` (verified via `opencode session list`; title `"Retrieving yesterday's full chat as proof"` — this session created the improvement plan, all three phase specs, master prompt, and this review).
   - `opencode` CLI on this machine supports `opencode session list` and `opencode export [sessionID]` (verified via `opencode --help`).
   - **Export it LAST — after code fixes and verification are complete in this session** — so the exported transcript shows the entire arc: catching Gemini's bugs → writing corrective specs → verifying fixes.
   - Export raw JSON without PowerShell encoding corruption (`cmd /c` redirect avoids UTF-16 BOM issues):
     ```bat
     cmd /c "opencode export ses_d38880d16ffe4t8K0J7kwiL6BC > ai-chats\02-build\03-opencode-planning-and-review-session.json"
     ```
     (If `>` writes UTF-16 via PowerShell on your shell version, `cmd /c` above bypasses PowerShell redirection.)
   - Convert JSON → `.md` with a **small deterministic Python script** (not an AI prompt) that writes every message's text parts in order (`## User` / `## Assistant`), preserving user messages **100% verbatim** and assistant text replies verbatim, skipping tool stdout noise with a bracketed `[tool output omitted — full record in companion .json]` marker. Keep the `.json` next to `.md` — just like `02-opencode-build-session.md` + `.json` already in your folder, which reviewers can cross-check for verbatim fidelity.
3. **Claude planning conversation(s):** full `.md` export showing your messages in full and Claude's replies in full (replace/supplement `02-build/00-planning-prompt.md`; keep `plan/` files alongside labelled as extracted plan artifacts).
4. **Research conversations (ChatGPT, Perplexity, Gemini, DeepSeek):** full `.md` exports of the actual back-and-forth chats with your messages in full — not just research report PDFs or prompt-only files. Check `01-deepseek...md`: if it is only the final report text, export the full chat `.md` too.

### Cleanup & self-verification before push

- Update `ai-chats/README.md` so every row points to an existing `.md` file and contains **no** `Prompt saved` / `*(export ...)*` placeholder phrases.
- Remove or move duplicate research PDFs so reviewers don't open a 1 MB PDF thinking it is a required chat `.md`. (Never delete raw JSON session exports.)
- Run this quick PowerShell audit locally:
  ```powershell
  Get-ChildItem -Recurse ai-chats -Filter *.md | ForEach-Object {
    $t = Get-Content -Raw $_.FullName
    [PSCustomObject]@{ File = $_.FullName; KB = [math]::Round($_.Length/1KB,1); UserTurns = ([regex]::Matches($t, '(?m)^#+\s*User|^\*\*User|^User:')).Count; Placeholder = ($t -match 'Prompt saved') }
  } | Format-Table -AutoSize
  ```
  Every chat `.md` should show `UserTurns >= 1` (and `> 1` for multi-turn chats), non-trivial `KB` matching a real conversation, and `Placeholder = False`.

---

## 7. Actionable fix plan (code + tests + docs + human deliverables)

**Standing guardrail:** Per your instruction, **nothing in `src/` has been modified yet.** Every code item below needs your explicit go-ahead before I edit files.

### 7.1 Must-fix code pass before recording video (`FIX-01`…`FIX-12`)

Estimated **2.5–3.5 hours** including tests. Ordered to group related edits and keep existing 33 tests green (with one intentional update to the P1.5 count test documented in `FIX-02`).

#### `FIX-01` — Print completeness & self-contained paper text (`H-03`, `L-01`) — `[SPEC-DEV]`/`[CODE]`/`[SPEC-FLAW]`
- **`Timeline.tsx`:** Map over all `story.years` instead of `visibleYears` (`:96–97`) and compute `inFilter` per year card from filter predicate (`filterTimelineYears` applied to a Set of FYs). Apply `inFilter ? '' : 'hidden print:block'` on each year `<li>` so `Ctrl+P`, menu Print, and `page.pdf()` all print the full timeline without relying on `beforeprint`. Keep chip bar `no-print`. Add `print-allow-break` to Timeline `<ol>` (`:96`).
- **`Summary.tsx:30–42`:**
  - Line 31 header: `FileSure Company Story — Client Brief · {dateLabel}` where `dateLabel` formatted once via `new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })`.
  - Replace `story.note ?? fallbackNote` so source note (`Generated locally from uploaded JSON. Verify flagged figures against original MCA filings.`) always renders and `story.note` renders alongside it (never suppressing the verification caution).
- **`App.tsx` print-only `<p>`:** Change to `Raw filing JSON omitted from print view.` (drop `available via Download JSON`).
- **`Issues.tsx:48–49,105–111`:**
  - Replace hardcoded `"Missing required fields (such as...)"` (`M-09`) with a short derived summary of actual `invalidRecords[].reasons` (e.g., `"Common reasons: unrecognised unit, invalid date"` — write tiny pure helper `summarizeInvalidReasons(invalidRecords)` in `view.ts` + unit test).
  - Remove `"under All filings as filed below"` from paper text. Keep screen cap at 30 IDs, and when `unplacedExtra > 0` render an additional `<p className="hidden print:block ...">` containing all unplaced IDs (or `id: firstReason`) so IDs 31+ appear on paper instead of pointing to a hidden section.
- **`src/index.css:57–63`:** Scope `break-inside: avoid-page` to `.print-card` (and KPI/chart wrappers) rather than bare `section` (aligns with P3.3 prose line 135).
- **Tests:**
  - Playwright: generate PDF with Timeline `Accounts only` active → assert non-account event ID (e.g. `LOAN-1920`) **is present**; with Issues `High priority` active → assert Low issue IDs and Unplaced IDs present; with >30 invalid records → assert ID #45 present in PDF text; assert header matches `/Client Brief · /` and text contains `MCA filings`.
  - Vitest: `summarizeInvalidReasons` for unit vs date errors.

#### `FIX-02` — One canonical issue count model (`H-06`) — `[SPEC-FLAW]`
- Add pure helper in `view.ts`:
  ```ts
  export function computeIssueCounts(issues: Issue[], invalidRecords: unknown[]) {
    const unplacedCards = invalidRecords.length > 0 ? 1 : 0
    const high = issues.filter((i) => i.severity === 'high').length + unplacedCards
    const check = issues.filter((i) => i.severity === 'medium').length
    const note = issues.filter((i) => i.severity === 'low').length
    return { all: high + check + note, high, check, note }
  }
  ```
- Use in `story.ts:141–142` (`issueCount = counts.all`, `highIssueCount = counts.high`) **and** `Issues.tsx:31–36`. Sentence 4 (`story.ts:147–148`) then automatically agrees with the `High priority` chip.
- Update P1.5 test (`logic.test.ts:329`) and README/spec wording to card-count rule (`+ 1` unplaced card, matching `phase-2-features.md:98–102`).
- **Test:** Vitest parameterized `[0, 1, 2, 5, 10]` invalid records → `summary.highIssueCount` equals chip `high` and `high + check + note === all`.

#### `FIX-03` — Unit-outlier honesty & stop neighbour blame (`H-05`, `M-10`) — `[CODE]` + `[SPEC-FLAW]`
- **Neighbour blame (`issues.ts:258–295, 341–355`):**
  - When one interior candidate (`B1`) fails unique unit fit against two neighbours (`B0`, `B2`) that are themselves **consistent with each other** (e.g. within 2× of each other, or ratio `< OUTLIER_RATIO`), flag **only** `B1` as High `suspected-unit` and quote `B0`/`B2` inside `B1`'s message for context — do **not** also emit High `suspected-unit` on `B0` and `B2` from endpoint guard.
  - Endpoint rule (`:341–355`) should only flag an endpoint if ≥2 other account years agree with each other and disagree with endpoint by `OUTLIER_RATIO` (for 2-year-only datasets, don't flag High unit suspect solely from 1 neighbour ratio unless auto-correct has unique fit — keep warn-only careful).
  - **Hard guardrail:** Keep sample `S1239` auto-correction outcome **byte-identical** (`logic.test.ts:106` and `expected_values.json` assertions must pass unchanged — spec P3.2 line 79 explicitly required this).
- **Headline growth honesty (`story.ts:115–133`):**
  - Compute `suspectFys` = Set of `financialYear` of filings referenced by warn-only `suspected-unit` issues.
  - When choosing YoY pairs for the growth sentence, skip any pair where `current.fy` or `previousFy` is in `suspectFys`. If high-value jumps were skipped, use an explicit caution sentence instead, e.g. `"Growth figures are withheld for years with unresolved unit warnings — verify before quoting percentages."` (or append that caveat). Leave clean sample's exact sentences unchanged (test P1.5 sample strings at `logic.test.ts:217` and sentence tests must pass unchanged).
- **Tests:** S8A (`1000, 40, 1100` lakhs) → only `B1` flagged High `suspected-unit` (`B0`/`B2` not flagged), and `story.summary.sentences.join(' ')` does **not** contain `2650.0%` or `jumped 2650`; endpoint jump case does not produce clean `9900.0%` claim; sample sentences exact-match baseline.

#### `FIX-04` — Bounded UI lists, bounded messages, grouped validation (`H-04`) — `[CODE]` + `[QA-GAP]`
- **Summary loans (`Summary.tsx:268–292`):** Render `items.slice(0, 20)` rows and, when `items.length > 20`, render a footer line `+ {items.length - 20} more loan entries — see year cards below` (keep conflict count pill in header so totals still accurate).
- **Timeline events per year (`Timeline.tsx:230`):** Use local expanded-state (`useState<Record<string, boolean>>`) so collapsed year renders `row.events.slice(0, 25)` plus a `no-print` button `Show all {row.events.length} events for FY ...` and expanded state renders all. **Do NOT put unrendered items inside a closed `<details>`** — P3.1 asserts `0` `<li>` inside closed `<details>` (`phase-3-polish-submit.md:61`). Also cap print overflow reasonably or accept 25–50 events/year in print with a print-only count note so PDF never balloons to thousands of pages.
- **Message ID truncation (`issues.ts`):** Add `formatIdSample(ids: string[], max = 10)` → `"A, B, ... and N more"` and use it in place of `.map(f => f.id).join(', ')` at:
  - `:179` (conflict message — keep `filingIds` array complete),
  - `:471` (`loan-orphan-repayment` message — also include `unmatchedRepayments.length` count and orphan amount context),
  - `:553` (`date-formats` message),
  - `:593` (`derived-fy-note` message).
- **Group validation issues by field/reason category, not raw bad value:**
  - Locate validation grouping in `issues.ts` (test `logic.test.ts:538` covers grouping) and group unknown-unit errors under one stable group key (`unit:unrecognised`) rather than key including `"weird-unit-0"` — put up to 3 example unit strings in message text and all IDs in `filingIds`. Keep `logic.test.ts:538` green (total `filingIds` count preserved, unique issue IDs).
- **Tests:**
  - Vitest across stress fixtures: `issues.every(i => i.message.length <= 600)`; `issues.length` small on 1,500-distinct-unit fixture (e.g. `< 50`) while total invalid/unplaced counts unchanged; issue IDs unique.
  - Playwright on realistic 5k & many-units fixtures: `totalEls < 5,000`, `pageHeight < 60,000` at 1280px, closed `<details>` `<li>` count = `0`, click→render `< 300 ms` (or assert `< 500 ms` generous CI margin while recording ms), restore `< 300 ms`.

#### `FIX-05` — Visible keyboard focus & mobile `"Load JSON"` link (`L-02`, `L-06`) — `[CODE]`
- **`LoadData.tsx:79` file `<label>`:** Add `focus-within:border-accent focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2` (keep existing classes). Add `focus:outline-none` only on inner input if needed to avoid 1px artifact.
- **`src/index.css:18–21`:** Add `input:focus-visible,` to global focus selector list.
- **`LoadData.tsx:174` textarea:** Remove `focus:outline-none` (let global `textarea:focus-visible` ring apply) or add explicit `focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2`.
- **`App.tsx:74–108` nav + `LoadData.tsx:57` section:** Add `id="load-data"` and `scroll-mt-20` to LoadData `<section>`; add `<a href="#load-data" className="... min-h-[44px] ...">Load JSON</a>` in nav visible on mobile (e.g. always visible compact link, or `sm:hidden` plus existing desktop links).
- **Tests (Playwright):** Tab repeatedly until file input focused → assert `<label>` computed `boxShadow !== 'none'` (ring) or `outlineStyle !== 'none'`; Tab to textarea → visible outline; at 360px click nav `"Load JSON"` → LoadData bounding box top is below sticky nav and above viewport bottom.

#### `FIX-06` — Annual-return derived FY labels & honest coverage note (`M-01`) — `[CODE]`/`[SPEC-FLAW]`
- **`view.ts:154–159` `describeEvent`:** When `filing.fyDerived` is true, include `(FY estimated from filing date — verify period)` in both annual-return and accounts descriptions (print-visible, unlike `RawList`'s `(derived)`).
- **`issues.ts:571–583` `annual-return-coverage`:** Build `returnFys` only from returns with `!f.fyDerived` (explicit `financial_year` in JSON). If there are `fyDerived` returns, mention them explicitly in message without asserting `"none for FY X"` against their guessed year, e.g. `"Annual returns with stated FY are in this file for FY ...; N return(s) had missing FY and were placed by filing date (verify period): S1015."` Never emit `"none for FY 2016-17"` when a return whose period is uncertain is in file and only FY 2016-17 is at question — best is exclude derived-FY returns from the `withoutReturns` computation entirely by only comparing `accountFys` against confirmed `returnFys` and listing unconfirmed FYs as `"unconfirmed"` rather than `"none"`. Simplest safe wording: change `"none for FY ..."` to `"no annual return with an explicit FY label found for FY ..."` and append derived-return note.
- **Test:** Vitest S4 (`S1015` `financial_year` deleted) → coverage message does not flatly claim `none for FY 2016-17`, and `describeEvent` for `S1015` contains `estimated` / `filing date`.

#### `FIX-07` — P2.4 tooltip exactness, corrected-basis label, full FY gap footnote (`L-03`) — `[SPEC-DEV]`/`[CODE]`
- **`view.ts:44` `correctionNote`:** Use `formatLakhExact` instead of `formatLakh` → `Filed as ₹8.91 L revenue / ₹0.77 L profit in "lakhs"`.
- **`view.ts:46–48` `asFiledComparisonNote`:** Include spec phrases and exact values, e.g.:
  `As filed: ₹8.91 L (declared unit: ${fromUnit}) — Corrected value: ${formatLakhExact(revenueLakh)} (see Corrected view)` (or return structured fields / two note strings rendered on two `<p>` lines in `ChartTooltip` `Charts.tsx:56–61` so both strings read cleanly).
- **`Charts.tsx:52` main tooltip value:** In As-filed mode use exact formatting (`formatLakhExact(point.value)`). Pass `activeMode` prop to `ChartTooltip` so it can choose `formatLakhExact` for `asFiled` and `formatLakh` for `corrected`.
- **`Charts.tsx:230–234` banner:** Append `"Summary KPIs, table values and YoY %, and the data audit remain based on corrected figures."`
- **Gap footnote (`Charts.tsx:117` and `:411–416`):** Keep `gapYears` in current axis-label format for `ReferenceLine` (`:285` — verify `chartSeriesPoints` label field so dashed lines don't detach from bars!), and add separate `gapFullLabels` (`'FY ' + y.fy`) used **only** inside footnote text at `:413` → `"FY 2020-21: no accounts filed..."`.
- **Tests:** Vitest `chartSeriesPoints` asFiled notes contain `As filed:`, `declared unit:`, `8.91`, `Corrected value:` (check existing `logic.test.ts:469` expectations and update if they locked `8.9`). Playwright: hover As-filed FY 2023-24 bar via chart wrapper coordinates → assert tooltip text contains `As filed: ₹8.91 L` and `declared unit: lakhs`; assert banner text contains `remain based on corrected figures`; PDF text contains `FY 2020-21: no accounts filed`.

#### `FIX-08` — Loan wording, orphan doubt markers, footer & alert copy, minor polish (`L-05`, `M-02`, `M-03` UI, `L-07`) — `[CODE]`
- **`Summary.tsx:279–282`:** When `item.status === 'Date conflict — verify'` (or `payDate < regDate`), render ` · Repayment form dated ${formatShortDate(item.payDate)} (${item.payId}) — before registration` instead of ` · Repaid ...`. Keeps `README.md:58` promise `"do not claim when repaid"`.
- **`Summary.tsx:301`:** `in filing order` → `in filing-date order`.
- **`App.tsx:176` footer:** Change to `"Revenue and profit are in ₹ lakh; loans, allotments and capital are in ₹ (with lakh/crore equivalents where shown). Nothing leaves your browser."`
- **`LoadData.tsx:70–75` + `App.tsx`:** Pass `hasGoodView={story.hasFilings}` (or `showLastViewNote`) to `LoadData` and render `<p>Your last good view is still on the page.</p>` only when `hasGoodView` is true. On empty state hide redundant duplicate reset in `LoadData` so only one `"Back to the sample"` shows (`App.tsx:160` / `LoadData` prop).
- **Orphan loan doubt on Timeline (`M-02`, `view.ts:122,128`):** Pass set of orphan repayment `uid`s into `describeEvent` alongside `conflictFilingUids` (or rename param to `uncertainLoanUids` with appropriate suffix text) so orphan repayments show ` — no matching registration on record` on Timeline on every year they appear. Also attach orphan issue ID to each orphan's `YearRow.issueIds` via `fyList` (add optional `fyList?: string[]` on `Issue` in `types.ts` and match in `story.ts` year issue mapping) — still 1 issue card, badges on all affected years.
- **Single loan pairing source (`Timeline.tsx:24`, `M-03`):** Memoize (`useMemo(() => pairLoans(story.events), [story.events])`) at minimum — better, read pair status from `story.loans` via uid map so Timeline and Summary cannot diverge.
- **`view.ts:69–83` `computePerShareInr` (`L-07`):** Round to 2 decimals (`Math.round(val * 100) / 100`) so `₹12.5` isn't shown as `₹13`.
- **`Timeline.tsx:162` & reveal highlight (`L-07`):** Remove `sm:min-h-[32px]` on badge anchors (keep `min-h-[44px]`); add temporary highlight class (`ring-2 ring-accent`) on revealed issue `<li>` via `revealedIssueId` state in `App.tsx` cleared after ~2.5s.
- **Tests:** Vitest `computePerShareInr(1000, 80)` → `12.5` (check `logic.test.ts:451` expectation and update if it asserted `13`); orphan `describeEvent` contains doubt phrase. Playwright: sample loan conflict row text contains `before registration` and does not contain `· Repaid 30 Jun 2019`; empty-state `[]` then `{}` alert does not claim last good view on page.

#### `FIX-09` — Shareholder trail chronological FY order & column alignment (`L-04`) — `[CODE]` (alignment) + `[SPEC-FLAW]` (order)
- **`story.ts:217–230` `shareholderTrail`:**
  - Filter annual returns with `typeof shareholders === 'number'` (or raw numeric via helper if FIX-11 coerces).
  - Dedupe by `financialYear` keeping latest `filed` (tie-break `inputOrder`).
  - Sort ascending by `fyStart(financialYear)` (chronological FY order — **not** `filed` date).
  - Keep `fy` full (`'2021-22'`).
- **`Summary.tsx:214–226` layout:** Render paired vertical columns so number and label always share a center axis — each column `<div className="flex flex-col items-center gap-0.5"><span className="font-semibold ...">{s.count}</span><span className="text-xs text-muted">FY {s.fy}</span></div>` with arrows placed in separate non-wrapping separator elements **between** column boxes (or CSS `grid` with shared tracks). Label `FY {s.fy}` (check `logic.test.ts:451` to see if test checks `shareholderTrail` objects — test checks logic shape, labels are UI-level; update if any string assertion).
- **Tests:** Vitest late-filed earlier FY orders chronologically and duplicate FY dedupes. Playwright on sample & late-filed custom data at 360px and 1280px: each number `cx` vs its FY label `cx` difference `< 3px`.

#### `FIX-10` — Gap model, multi-FY badges, unplaced AOC-4 & conflict/unit false positives (`M-06`, `M-07`, `M-08`) — `[CODE]`/`[SPEC-FLAW]`
- **YoY calendar-adjacency guard (`story.ts:303`):** Compute `yoyRevenuePct` only when `fyStart(current.fy) - fyStart(prev.fy) === 1` (and `prev` not a gap row — existing `previousStatus` check). Kills `yoy=100` across omitted 13-year chasms.
- **Omitted >10y gap visibility (`M-07`):** Have `issues.ts:378–388` large-gap issue anchor to an existing visible FY for badge reveal (or render one compact non-year Timeline card per omitted span from a single `omittedSpans` list on `Story` so anchor target exists and gap is visibly explained without 13 phantom year rows). Simplest low-risk fix: keep `Issue.fy` as-is for label text but ensure `filingIds`/badge navigation never breaks and add omitted span note in chart footnote (compute omitted spans in `story.ts` and pass to `ChartFootnotes` via `Story` field `omittedGapLabels: string[]` rendered as `"Long gap with no accounts filings: FY 2005-06 to FY 2017-18 (13 years) — omitted from axis"`).
- **Multi-FY range issue badges (`M-07` S5B, `issues.ts:414–419`):** Add `fyList: run` on range `missing-accounts` issues and match `row.issueIds` in `story.ts` via `issue.fyList?.includes(row.fy)` so every missing year in `2018-19..2020-21` gets the badge while issue count stays 1.
- **Unplaced AOC-4 vs missing-accounts High (`M-07`):** Pass FYs of invalid records whose raw `form` classifies as accounts (e.g. AOC-4 forms) into `detectMissingYears` and exclude those FYs from `"No accounts filed"` High issues (instead surface in handling text `"AOC-4 for FY ... could not be read — see Unplaced records"` or rely on Unplaced High card). Never claim both `"No accounts filed for FY X"` and list an AOC-4 for FY X as an unread filing.
- **S6 card copy (`Timeline.tsx:224`):** When `row.events.length > 0`, render `"No annual accounts on file for FY {row.fy} — {row.events.length} other filing(s) below (no estimates)."` instead of `"Shown as a gap"`.
- **Identical figures re-filing vs High conflict (`M-06`, `issues.ts:35–45, 170–185`):** Separate financial comparison (`revenueLakh`, `profitLakh`) from metadata `filed` date. When group figures are identical across duplicate IDs: choose latest `filed` (tie-break inputOrder), emit Low `Note` (`"FY 2019-20 accounts appear in 2 filings with identical figures (A1, A2); used latest filing A2"`) instead of High `conflict` and instead of dropping A2 as exact duplicate by `id`. Keep existing High `conflict` when figures actually differ. Ensure existing duplicate test `S1081` (`logic.test.ts:78` — exact same `id` duplicate) still passes (same `id` exact path stays as-is; only different IDs sharing FY take the new financial-signature path).
- **`mixed-units` canonical pre-correction unit (`M-08`, `normalise.ts:210–211`, `issues.ts:534`):** Store immutable `declaredUnit` (canonical key: `lakh`/`lakhs`/`lacs` → `lakh`, `crore`/`crores` → `crore`, `rupee`/`rupees`/`inr` → `rupees`) on `NormalisedFiling` alongside original display `unit` (or canonicalize `unit` consistently everywhere since conversion switch already handles `lakhs`/`crores`/`rupees` — check `convertToLakh` `normalise.ts:129–141` supports both singular and plural first!). Compute `mixed-units` from `declaredUnit` so auto-correction doesn't manufacture a `mixed-units` warning.
- **Tests:** Vitest S5A (no `yoy` across >10y hole), S5B (`issueIds` contains range ID on all 3 missing FYs), unplaced AOC-4 + other accounts (no `"No accounts filed"` High for unplaced AOC-4's FY), `A1`/`A2` identical figures → Low note not High conflict and uses `A2`, `'lakh'` vs `'lakhs'` → no `mixed-units`.

#### `FIX-11` — Classifier polarity & non-accounts numeric strings (`M-04`, `M-05`) — `[CODE]`/`[SPEC-FLAW]`
- **`normalise.ts:16` classifier:** Replace `/(repaid|repayment|closed|satisf|paid)/` logic so:
  - `^chg[-\s]?4\b` → `loan-repaid` (explicit form code wins).
  - Text branch requires `s.includes('loan')` AND `/\b(repaid|repayment|closed|satisfied|satisfaction)\b/.test(s)` AND NOT `/\b(not\s+paid|unpaid|non[-\s]?payment)\b/.test(s)`. Drop bare `paid` and bare substring `satisf`/`repay` partial over-matching (or use `\brepay\b` only with not-paid guard — safest word-boundary set above).
  - Also update `loan-registered` pattern `normalise.ts:19` similarly to word boundaries if needed (it has no negation trap like `paid`, just `avail`/`taken` — fine to leave).
  - Add mapping for common MCA form codes in `normalise.ts:8–35` where clean 1-line regex exists (`^dir[-\s]?12\b` → director kind only if form `fields` indicate appointment/cessation, else keep `'other'` to avoid misclassifying — **recommend keeping `DIR-12` as `'other'` unless event type known, since DIR-12 covers both joining and leaving!** That's a domain safety point: DIR-12 is filed for *both* appointment and resignation, so blindly mapping all DIR-12 to director-joined would create false events. Instead just ensure `normalise.ts` doesn't throw `"unknown form"` validation error for well-known MCA form codes if `'other'` currently triggers unknown-form error — verify `normalise.ts:165–176` before touching: known MCA codes like `DIR-12` should be allowed as `'other'` without being called an unknown form!). Good nuance — do not blindly map DIR-12 to director-joined.
- **Non-accounts numeric strings (`M-04`, `view.ts:125–139`):** Add helper `readDisplayNumber(v: unknown): number | null` accepting finite `number` or non-blank numeric `string` (`Number.isFinite(Number(v))`). Use for `amount_inr`, `raised_inr`, `capital_inr`, `shares` in `view.ts` and `loans.ts:23` `readAmountInr` and `story.ts` allotment `raisedInr` / annual return `shareholders` — keeping accounts `revenue`/`profit` strict per P1 tests.
- **Tests:** Vitest classifier cases: `"Loan not paid"`, `"Loan unpaid"` → **not** `loan-repaid`; `"Loan repaid"`, `"Loan repayment"`, `"CHG-4"` → `loan-repaid`; `"Loan registered"`, `"CHG-1"` → `loan-registered`. Numeric string `amount_inr: "5000000"` renders formatted amount in `describeEvent`.

#### `FIX-12` — README & committed browser QA (`L-08`, P3.5 item 2) — `[CODE]`/`[QA-GAP]`/`[HUMAN]`
- Edit `README.md`:
  - `:5` real live URL after deploy (no sign-in needed); `:6` real screenshots committed (e.g. `docs/screenshot-desktop.png`, `docs/screenshot-mobile-360.png`) and embedded `![Desktop](docs/screenshot-desktop.png)`.
  - `:3` units sentence matching new footer.
  - `:34–44` data-flow diagram: add `loans` step (`src/logic/loans.ts` — loan pairing & status summary consumed by `story.ts` and Timeline) and change `React UI ... (display only; no calculations in components)` to `React UI src/components/* + view.ts (formatting & display selectors in view.ts; domain calculations in src/logic)`.
  - `:72` fix input examples to match verified browser behavior: `{}` and `{"filing":[]}` → specific error alert, previous story kept; `[]`, `{"filings":[]}` and whitespace-only text → `"No filings found"` state; broken JSON and >1 MB → plain error message.
  - `:76` Known limits update (`Only revenue and profit are modelled` → describe revenue/profit series plus modelled loan pairing, allotments, director changes, annual-return shareholder counts; note partial loan repayments only supported if `FIX-13` below done, else note conservative exact-amount pairing limit; note annual-return derived FY caveat if applicable).
  - Add short **DOM XSS verification** bullet under `QA results` (verified in Chromium: HTML/script/event-handler payloads in company name, note, filing IDs, lender, director fields render as literal text; 0 injected `script`/`img`/`on*` attributes; global XSS flag unset). Test name at `logic.test.ts:238` already accurate.
  - Update test count block if tests added (e.g. 33 → N tests) with real `npm test` output.
- Commit browser verification script under `scripts/` (e.g. `scripts/verify-browser.mjs` using Playwright, run against `vite preview` port 4173) covering: sample numbers, mobile 360px overflow, print-all under both Timeline and Issues filters, focus visibility, and realistic 5k budgets. Keep `tmp/` gitignored.

### 7.2 Optional P1 domain hardening (only after P0 is done, committed, and chats exported)

If you still have ≥4 hours before video, these raise domain credibility further:
- **`FIX-13` — Smarter loan matching (`M-03`):**
  - `loans.ts:19` `normalizeLender`: strip legal/entity suffixes and punctuation (`ltd`, `limited`, `pvt`, `private`, `corporation`, `corp`, `inc`, trailing `.` / `,`, extra spaces) while keeping distinctive bank/company words (`"HDFC Bank Ltd."` → `"hdfc bank"`, `"State Bank of India"` stays distinct from `"Bank of India"` — never strip `"of india"` or generic words that merge different banks!). Unit-test `"HDFC Bank"` vs `"HDFC Bank Limited"` match and `"Bank of India"` vs `"State Bank of India"` do **not** merge.
  - Partial repayment support: if a repayment matches lender group with `repAmount < regAmount` and reg still has unrepaid balance, apply partial credit (`remainingAmount` tracked on open lot) with status `'partially-repaid'` (or display `"Partially repaid (₹X of ₹Y)"`) instead of orphaning repayment; only close registration when cumulative repayments reach principal. Keep FIFO chronological order. Add Vitest partial-instalment test.
- **`FIX-14` — Replace remaining blind spots in `Known limits` honesty:** Once fixes done, update `README.md` Known limits so nothing listed as broken is actually fixed (and nothing fixed is still listed as broken).

### 7.3 Suggested video rundown (5–10 min, camera on, unscripted feel — aim ~7 min)

Weight your time toward **AI steering (35%)** and **architecture (20%)**, not just clicking buttons:
1. **0:00–0:45 — Problem & live product on laptop + phone:** Show hosted live link; tell Tarangini story in 30 seconds; show 360px responsive layout and `"Load JSON"` shortcut.
2. **0:45–2:00 — Architecture (20 pts):** Walk whiteboard-style through `parse → normalise → loans → issues → story → view → React` in `README`/IDE; explain why logic is pure (no DOM imports → 33+ unit tests in milliseconds), 1 MB client-side cap, nothing uploaded to server, lazy charts + Suspense.
3. **2:00–5:00 — AI steering (35 pts) — your strongest segment:**
   - Show 2–3 concrete examples from your actual exported chats/specs: e.g. how you steered research into specs, then caught edge-case bugs and wrote surgical phase specs with exact acceptance tests.
   - **Own a `[SPEC-FLAW]` honestly (high-scoring move):** show one contradiction you found in your own spec (e.g. P1.5 vs P2.3 count rule `+ invalidCount` vs `+ 1 card`), explain how you found it by running an adversarial test rather than trusting "done", how you fixed spec + code + test together, and how you verified in real PDF/DOM. This proves genuine steering rather than prompt forwarding.
   - Show `ai-chats/` verbatim exports and how you used them to audit what AI claimed vs what code did.
4. **5:00–6:30 — Edge cases, print & a11y:** Load a custom messy JSON on live site (unit outlier, revision, loan conflict, invalid record), show As-filed/Corrected toggle tooltip (`₹8.91 L (declared unit...)`), filter timeline then Print to PDF proving complete dated client brief, keyboard Tab showing visible focus ring on file chooser.
5. **6:30–7:00 — Wrap:** Honest known limits (partial repayments / derived FY where applicable) and what you'd build next (full balance sheet / cash flow).

---

## 8. Pure `[SPEC-DEV]` items, ruled-out false positives & countdown schedule

### 8.1 Pure / primary `[SPEC-DEV]` items (Gemini missed explicit spec instructions)

Keep this list handy if someone asks "what did Gemini actually fail to follow?" — it is short and precise:

1. **`H-03` Timeline print safety:** P3.3 spec (`phase-3-polish-submit.md:133–139`) required client brief PDF to contain full timeline/summary content regardless of filters and explicitly required testing PDF while filter active. Gemini hid filtered timeline years via unmounted `visibleYears` (`Timeline.tsx:97`) with no `beforeprint` reset and didn't assert timeline completeness in PDF.
2. **`L-01` Print header `<date>` and MCA source note (`Summary.tsx:31,40`):** P3.3 line 133 explicitly gave `"FileSure Company Story — Client Brief · <date>"` and `"Generated locally from uploaded JSON. Verify flagged figures against original MCA filings."` Gemini omitted `<date>` and omitted the source note string entirely (and `story.note ?? fallbackNote` replaces verification caution). (`"available via Download JSON"` and `section` avoid CSS were spec's own text — not here.)
3. **`L-03` P2.4 tooltip label / declared unit & item 4 corrected-basis label:** P2.4 item 2 explicitly wrote `show "As filed: ₹8.91 L (declared unit: ...)"` — Gemini's `asFiledComparisonNote` (`view.ts:46–48`) omits `"As filed:"` and `(declared unit: ...)`. P2.4 item 4 explicitly asked to label KPIs/table YoY/audit remain corrected — omitted from `Charts.tsx:230–234` banner. (`₹8.9` rounding is half-spec tension, noted in Section 5 item 9.)
4. **`L-08` P3.5 item 2 README DOM-XSS record:** `phase-3-polish-submit.md:185–186` asked to (a) adjust overpromising XSS test name and (b) record short DOM XSS verification note in README. Gemini did (a) (`logic.test.ts:238` — credit) but skipped (b).

Everything else High/Medium is either `[CODE]` robustness logic Gemini wrote imperfectly (with `[QA-GAP]`) or `[SPEC-FLAW]` rules our specs gave it.

### 8.2 Ruled-out false positives — DO NOT spend time "fixing" these

Protect your remaining hours: these were checked and are **not** bugs (or excluded by your instruction):

| Item | Verification result | Action |
|---|---|---|
| Share URLs / share-link accessibility | Excluded per your explicit instruction | **Ignore completely** |
| Shareholder trail "missing" on default sample | Renders `2 → 2 → 5` with `FY 16-17`, `FY 17-18`, `FY 22-23`. False alarm caused by CSS `uppercase` + `innerText` | Only fix alignment (`L-04`) and FY sort order |
| Horizontal page scroll on mobile (`min-w-[540px]` table) | No page overflow at 360px or 320px (`scrollWidth === innerWidth`, 0 non-table overflowing elements); table inside `overflow-x-auto` | **Leave as-is** |
| Timeline → Issues reveal broken / hidden under sticky nav | `<a href="#issue-...">` links work, reset `Note` filter to `All`, target lands at `top: 80px` below nav bottom `69px` (`scroll-mt-20`) | Works; optional highlight ring only (`L-07`) |
| Issues severity filter hides issues/Unplaced in print | All issue `<li>`s and Unplaced block use `hidden print:block`; verified off-filter Low issue and `BAD-UNPLACED-XYZ` present in generated PDF | **Leave `Issues` print mounting as-is** (only Timeline `H-03` broken) |
| Test at `logic.test.ts:238` still overclaims DOM XSS prevention | Already renamed by Gemini to `'preserves literal HTML-like strings without executing them (rendered as text by React)'` — accurate | Don't rename again; only add README XSS note |
| As-filed footnote missing from PDF / "Compare hatched years" false claim / hatch legend shown in As-filed | Footnote `As-filed view: bars show...` **is** present in PDF (`pdfHasAsFiledFooter: false` earlier was wrong search needle); footnote explicitly says compare hatched years *in Corrected view* (correct); hatch legend swatch hidden in As-filed (`Charts.tsx:170–181`); legend `"Reported figure"` accurate for As-filed bars | **Leave footnote and legend logic alone** |
| Print `section { break-inside: avoid-page }` creating blank pages on sample | Sample PDF is 7 pages with chars/page `[1249, 997, 346, 1074, 669, 1580, 749]` — **zero blank/near-blank pages** | Low-priority CSS scope cleanup only (`FIX-01`), not an emergency |
| Whitespace-only text clearing to `"No filings found"` | Explicitly prescribed by our P1.2 spec (`phase-1-core-fixes.md:59`) and `parse.ts:9–10` implements it | Not a Gemini bug; leave behavior unless you choose to change spec |
| Two PDFs of 1,035,766 bytes in `01-research/reports/` | Different MD5 hashes — not byte-identical | Don't claim byte-identical; just tidy PDF duplicates when `.md` chats added |
| Loan amount formatted as `₹1.2 crore` | Readable and intended (`formatInr` + `formatCroreIfLarge`) | Keep crore formatting; fix only footer `"All figures ... ₹ lakh"` claim |
| `MGT-7` classified as unknown form | `normalise.ts:13` maps `/^mgt[-\s]?7a?\b/` → `'annual-return'` correctly | Only `DIR-12` etc. map to `'other'` (verify unknown-form validation on known codes before changing) |
| `S1239` unit fix uses margin / wrong unit string | Tests `logic.test.ts:106,156` pass: profit scaled by unit factor, margin not used to justify; declared unit is `"lakhs"` (so `"in \"lakhs\""` is right) | **Do not alter `S1239` outcome** — keep byte-identical |

### 8.3 Countdown schedule to Thursday 31 Dec, 11:59 PM IST

At last clock check (`Dec 30, 23:17 IST`), ~24h40m remained. Suggested protected timeline with buffer:

- **Tonight (Dec 30, ~23:30 – 01:30):**
  - Start your chat exports (`H-01`) — Gemini sessions, Claude planning, research chats. These take browser clicking/copying time and only you can do them.
  - In parallel (if you approve `src/` edits now), I implement `FIX-01`…`FIX-12` with unit + browser tests in a single focused pass, run `tsc`/`eslint`/`npm test`/`npm run build` and Playwright PDF/stress verification, and leave commits ready (or commit locally on `improvements` only if you ask).
- **Tomorrow morning (Dec 31, 09:00 – 12:00 IST):**
  - Create public GitHub repo, push branch and merge/set default branch (`main`) so default clone shows final app (`H-02`).
  - Deploy live URL (Vercel `vercel.json` already configured per README); test in Incognito on desktop and your phone (no sign-in wall, loads fast).
  - Update `README.md` live link + screenshots (`FIX-12`).
  - Finish remaining exports and **export this OpenCode session `ses_d38880d16ffe4t8K0J7kwiL6BC` LAST** once all steering/fixes are done; run mechanical JSON→`.md` converter; clean `ai-chats/README.md` placeholders; commit and push `ai-chats/` + `README.md`.
- **Tomorrow afternoon (Dec 31, 12:30 – 16:30 IST):**
  - Record 5–10 min video (Section 7.3 outline); upload where brief asks and verify playback in an Incognito window (video plays fully, camera/screen clear, no sign-in).
- **Buffer (Dec 31, 16:30 – 23:59 IST):** 7.5 hours of buffer. Do **not** leave first video recording or first `.md` exports past 17:00 IST.

---

## Appendix — Evidence & artifacts produced by this review (all in gitignored `tmp/`)

- `tmp/review-evidence/probe-results.json`, `probe-extra.json`, `logic-final.json`, `browser-final.json`, `last-tiny.json` — raw Playwright and logic measurements.
- `tmp/review-evidence/default-print.pdf` (7 pages, no blank pages), `asfiled-mode.pdf` (7 pages), `u6-filtered-print.pdf` (reproduces `H-03` missing filtered timeline year), `u1-clean-filter-print.pdf` / `u1-sample-high-filter-print.pdf` (confirm Issues print-all works).
- `tmp/review-evidence/fixtures/_stress-gemini.json`, `_stress-realistic.json` — stress fixtures used for measured numbers.
- Screenshots in `tmp/review-evidence/*.png` from desktop, 360px mobile, and print checks.

*(Working tree `src/` unchanged; `git status --short --branch` = `## improvements`.)*
