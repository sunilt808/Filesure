# Master Prompt for Gemini (Agent Mode / Gemini CLI — run from `D:\Shadowfox\filesure`)

Copy everything between the `=== PROMPT START ===` and `=== PROMPT END ===` lines and paste into Gemini CLI or Gemini Code Assist **agent mode** with workspace root `D:\Shadowfox\filesure`.

If you insist on using gemini.google.com web chat instead: attach all 4 markdown files (`tmp/improvements-plan.md`, `tmp/phase-1-core-fixes.md`, `tmp/phase-2-features.md`, `tmp/phase-3-polish-submit.md`) and replace the paragraph "The complete specifications are on disk..." with: "The complete specifications are in the 4 attached markdown files. Read all 4 in full before starting. Note that in web chat you cannot edit local files or run commands yourself — instead output complete updated file contents for each changed file (never partial snippets with '... rest unchanged'), one phase at a time, stopping after each phase so I can apply files, run tests locally, and paste results back to you." Expect to need multiple turns for this.

=== PROMPT START ===

You are implementing a fully specified 3-phase fix-and-improvement program on my FileSure project in `D:\Shadowfox\filesure` (React + TypeScript + Vite + Tailwind CSS + Recharts).

Work autonomously through all three phases with their tests and verification gates. Do not stop after Phase 1. Do not ask me minor preference questions — wherever a phase file lists recommended options, follow the recommended option. Only stop early if an external blocker makes continuing impossible (and even then, complete whatever part can be completed safely and report it precisely).

## 1. Spec files — read them from disk in full first

The complete specifications are on disk in `tmp/` (gitignored local planning files). Read all four files **in full** before writing any code:

1. `tmp/improvements-plan.md` — master roadmap, cross-feature dependencies, traceability matrix, and **Section 5 Global Execution Guardrails** (mandatory).
2. `tmp/phase-1-core-fixes.md` — implement code items **`P1.1` through `P1.9`**. (`P1.10` GitHub/Vercel account setup is human-only — do NOT do `P1.10` push/deploy steps, but read its context.)
3. `tmp/phase-2-features.md` — implement all six features **`P2.1`–`P2.6`** (`U5` Loan/Charges status summary, `U4` Capital & Ownership strip, `U1` severity filter chips, `U2` As-filed vs Corrected chart toggle, `U6` Timeline category filter, `U7` drag-and-drop JSON + sample presets including creating `src/data/messy-sample.json`).
4. `tmp/phase-3-polish-submit.md` — implement **code items only**:
   - **`P3.1`** (large-input performance, DOM bounds, pagination, missing-year grouping & integer FY math)
   - **`P3.5`** (accessibility, favicon, `engines.node`, copy-truth leftovers, README tap-target claim consistency, XSS test name honesty)
   - **`P3.4` and `P3.3` together** (`U8` lazy-load `Charts` + chunk split, and `U3` Print / Save as PDF — build them together so print works cleanly with lazy charts and with `U1`/`U6` filters and `P3.1` pagination; print must contain all issue cards and loaded charts, never `Suspense` fallback or filtered-out omissions)
   - **`P3.2`** (outlier auto-correction v2) is **optional**: attempt it only after `P3.1`, `P3.5`, `P3.4`, and `P3.3` are all complete and passing every gate, and skip it if there is any doubt about breaking existing sample behavior.
   - **DO NOT do `P3.6`–`P3.9`** (`ai-chats` transcript exports/share links, recording video, merging/pushing for submission, filling real live URLs). Those are human-only. Never create, edit, or synthesize anything inside `ai-chats/`. Never invent live URLs, video URLs, or share URLs. Leave README external URLs for me to fill — only update README internal facts that you have verified yourself (tap-target statement, accurate test counts you actually ran, accurate feature/architecture descriptions, accurate screenshot reference only if you actually add a real screenshot file inside the repo).

**Line-number drift rule:** line numbers cited in the phase files are from baseline commit `2b1e022`. As you edit files in earlier items, line numbers in later items will shift. Always locate code by function/component/symbol name (using search/read tools) rather than blindly editing by line number. Read each target file's surrounding code and `src/logic/types.ts` and `package.json` before editing.

## 2. Environment & safety rules (Windows, PowerShell 5.1)

- Shell is **Windows PowerShell 5.1**. **Never use `&&`** (it is a syntax error). Chain with separate lines or `; if ($?) { ... }`. Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` as separate commands.
- Never redirect JSON output with PowerShell `>` (it writes UTF-16LE). Write files as UTF-8 without corrupting non-ASCII characters like `₹`, `−`, `→`.
- Do not use inline `python -c` with nested quotes. If you write helper scripts, put them in gitignored `tmp/` (e.g. `tmp/check-x.mjs` or `tmp/verify-browser.mjs`) so they never pollute the git repo.
- A user-owned Vite dev server is running on **port 5173 (PID 31124)**. **Never kill or restart PID 31124.** Use `http://localhost:5173/` for dev-server browser checks. To verify production builds, run `npx vite preview --port 4173 --host 127.0.0.1` and test `http://127.0.0.1:4173/`, then stop only that preview process when finished.
- Keep all work on branch **`improvements`** (currently at `2b1e022`, identical to `main`). **Do NOT switch to `main`, merge into `main`, push to any remote, rebase, or rewrite history.** `tmp/` is gitignored — never force-add `tmp/`.

## 3. Mandatory order, phase gates, and commits

Execute strictly in this order:

1. **Baseline check (no edits yet):** run `git status -sb` (confirm branch `improvements`, clean tree), read `package.json` to learn exact scripts and test runner (currently `npm test` runs 17 tests), `src/logic/types.ts`, `src/logic/format.ts`, `src/logic/normalise.ts`, `src/logic/issues.ts`, `src/logic/story.ts`, `src/logic/view.ts`, `src/App.tsx`, and the component files. Run `npm test` once to confirm 17/17 baseline pass.
2. **Phase 1 (`P1.1`–`P1.9`):** implement + write tests for every item. Run Phase 1 Verification Gate from `tmp/phase-1-core-fixes.md` plus browser checks (Section 5 below). Do not start Phase 2 until Phase 1 gates pass. Once green, commit on `improvements`:
   `git add src` (plus any changed root config files you intentionally modified) then `git commit -m "fix: core data correctness, input handling, and mobile layout QA fixes"`.
3. **Phase 2 (`P2.1`–`P2.6`):** implement all six features + tests. Do NOT drop `U2` or `U6` unless you hit a genuine unresolvable conflict — these phase specs are already resolved; implement them cleanly. Run Phase 2 Verification Gate from `tmp/phase-2-features.md` plus all prior regression tests. Once green, commit on `improvements` with a clear `feat:` message.
4. **Phase 3 code items (`P3.1` → `P3.5` → `P3.4`+`P3.3` together → optional `P3.2`):** implement + tests. Run Phase 3 code verification (Section 4–6 below) including a production build + preview check on port 4173. Once green, commit on `improvements` with a clear `feat`/`perf` message (separate commits for `P3.1` and `P3.3`/`P3.4` are welcome).
5. Leave `improvements` checked out with a **clean working tree** (`git status` clean except ignored `tmp/`). Do not merge to `main`.

If a phase gate fails, fix the root cause within that phase before moving on. Never comment out failing tests, loosen TypeScript strictness, disable ESLint rules globally, or bypass gates to proceed.

## 4. Test requirements (every item, every bug)

Use the **existing test framework and conventions** in `src/logic/logic.test.ts` (check `package.json` `scripts.test` and existing imports first — match them; do not introduce Vitest/jsdom unless already configured). If pure UI helper logic is hard to test in Node, extract pure helpers into `src/logic/view.ts` or a small pure module in `src/logic/` and test them there.

1. **Regression tests that would fail on old code must exist for every fix:**
   - `P1.1`: shared `id` `"SAME"` across 3 accounts FYs → correction applied to only 1 row; duplicate input `id: "DUP"` + multiple validation issues → all `issue.id`s unique across every `Issue` array rendered (check `issues` and any `invalidRecords`-related issues), stable `uid`s.
   - `P1.2` / `parse.ts`: `{}` returns `payload: null` with missing `"filings"` message; `{"filing":[...]}` message includes typo hint; `{"filings":[]}` and whitespace and `[]` return empty filings with `errors: []`; non-empty bare array accepted; `null`/`42`/`{"filings":{}}` return their clear errors; `>`1 MB rejected; BOM-prefixed JSON parsed.
   - `P1.3` / `formKind`: `"AOC-4"`, `"AOC-4 XBRL"` classified `accounts` (and included in yearly accounts, not `"no accounts in this file"`); `"MGT-7"`, `"MGT-7A"` classified `annual-return`; `"CHG-1"` `loan-registered`, `"CHG-4"` `loan-repaid`; existing sample form strings unchanged; `describeEvent` works for MCA codes without crashing.
   - `P1.4`: every sample `Accounts` row's `financialYear` equals its `filings.json` `financial_year` (unchanged); accounts filed `2021-01-12` without `financial_year` derives `2019-20` with `fyDerived: true` (not `2020-21`); `"2020-2021"` normalizes to `"2020-21"`; whitespace FY treated as missing; `BADF` (`filed: "not-a-date"`, valid FY & id, revenue 10) is unplaced in `invalidRecords` and absent from chart/table `years`; `formatLakh` small non-zero values never format as `₹0.0 L`.
   - `P1.5` / summary & revisions:
     - Sample summary 4th sentence uses mutually exclusive buckets: `"9 things to check in the data: 3 high-priority items and 6 other notes."` and `highIssueCount === 3`. (If an old test asserted the old buggy sentence 4 string, update only that assertion to the new spec and mention it in your report.)
     - `1 invalid + 1 medium` payload → 2 things to check, `highIssueCount === 1`, no `"1 record could not be placed"` leaving 2nd item uncounted.
     - 2 unit corrections never yield `"and was corrected"` singular mismatch (that hardcoded sentence is removed by spec).
     - `"not revised"` note is NOT treated as revised; 2 `"Revised"` notes never produce `"with no \"Revised\" note"`; revision issue `handling` winner numbers equal final corrected `YearRow` numbers (test the repro where revision winner is also a unit-outlier correction, so old code failed with ₹0.0 L / −₹120.0 L mismatch).
     - `isCustom` true + no `note` does not produce `"Made-up company"`; singular year span formatting tested via pure helper or logic field.
     - Revenue `500 → 600` (+20%, no declines) does not say `"Growth was uneven"`; null latest revenue does not interpolate `"—"` into `"revenue reached —"`.
     - Part-year FY exposes `partYearFy` (or equivalent exported field) so jump/table/timeline can mark it.
   - `P1.6` / `src/logic/loans.ts` `pairLoans`:
     - Two separate loans from same lender (loan A registered & repaid 2020, loan B registered & repaid 2021) → **0** conflicts, 2 clean pairs.
     - `"ICICI Bank "` trailing space lender matched to `"ICICI Bank"`; genuine out-of-order repayment before registration for same lender+amount → 1 conflict pair (never N×M for 1 repayment vs 3 later registrations).
     - `formatInrCompact` for ₹1,00,000 does NOT return `₹0.0 crore`; handles `null` amount cleanly.
     - Sample's intended loan conflict (`S1190` / `S1102` or what `src/data/filings.json` and existing tests assert) still detected — verify against sample data first.
   - `P1.8` & `P1.9`: pure tick-selection helper test (if extracted — given `visible` FY array and max tick count, selected ticks ≤ max count, includes first and last, unique indices) and outlier warning tests: sample `filings.json` produces **zero** `suspected-unit-*` warnings and unchanged `expected_values.json` values; endpoint `1.5` lakh after `100,120,150,135` lakh produces a warning issue (not silent `−98.9%` with zero issues) without fake auto-correction.
   - `P2.1` loan summary helper: `Open` / `Repaid` / `Date conflict — verify` counts match `pairLoans`, company with zero loans renders nothing (`items` empty).
   - `P2.2` capital/ownership logic: incorporation capital, allotment per-share (`shares: 0` or `raised_inr: null` → `null`, never `Infinity`/`NaN`), total raised, shareholder trail sorted chronologically; absent data → `null`/empty so strip hides.
   - `P2.3` severity filter helper: pure filtering returns expected subsets, counts sum consistently (High + Check + Note = All cards), unplaced handling per spec.
   - `P2.4` chart series mapper (pure function taking `visible` rows and `'corrected' | 'asFiled'` mode): returns `filedRevenueLakh`/`filedProfitLakh` from `row.correction` in `asFiled` mode — verify `UnitCorrection` fields from actual `issues.ts` and `src/data/filings.json` (`S1239`) so values match tooltip numbers — and `row.revenueLakh`/`row.profitLakh` in `corrected` mode.
   - `P2.5` timeline category filter helper: `all` / `accounts` / `governance` use `kind` (MCA `AOC-4` counts as accounts; `CHG-1`/`MGT-7` count as governance).
   - `P2.6` `src/data/messy-sample.json`: add a test loading it via `buildStoryFromText` asserting `hasFilings` true, company `"Sunrise Agro Components Pvt Ltd"`, dataset's own `note` shown (not `"Made-up"`), ≥1 unit `correction`, non-empty loan summary & capital strip data, ≥1 `invalidRecords`, ≥1 `issues`, and all `issue.id`s unique.
   - `P3.1` scale/grouping logic: consecutive missing FYs grouped into one range issue while single `2020-21` in sample keeps exact `missing-accounts-2020-21` id and sample `status: "missing"` row; stray `1800-01` to `2024-25` span produces no `'1999-00'` row and bounded `years` length; validation issue grouping keeps total `filingIds.length` equal to affected records and unique `issue.id`s.

2. **Sample invariant:** Never modify `src/data/filings.json` or `src/data/expected_values.json`. Verify default sample values still match `src/data/expected_values.json` after all three phases. Do not break other sample assertions in `logic.test.ts` (only intentional copy-spec updates documented above may change, with explanation).

## 5. Browser / runtime verification (do real checks, not just claims)

Check what browser automation is available (`npx playwright --version` or `agent-browser --version` or installed node_modules). Do NOT kill PID 31124 on port 5173. Run browser checks against `http://localhost:5173/` and production build on `http://127.0.0.1:4173/` (`npx vite preview --port 4173 --host 127.0.0.1`).

When scripting DOM interactions in `eval` / Playwright `evaluate`:
- React 18 commits state updates asynchronously: use an `async` function and `await` ~80 ms after dispatching `input` event on a textarea (set value via native `HTMLTextAreaElement.prototype` value setter) before clicking Load, and `await` 150–220 ms after button clicks or `"Back to the sample"` before reading DOM.
- Set `document.documentElement.style.scrollBehavior = 'auto'` before measuring rects after scroll.
- Do NOT use `--full` screenshots to measure Recharts bar positions/colors (full-page capture resizes viewport and restarts bar animations). Measure `getBoundingClientRect()` on SVG `<text>`/`<rect>` elements directly.

Must verify and record actual results:
1. **No X-axis overlap:** at viewport widths **1280, 360, 320**, collect bounding rects of visible X-axis tick `<text>` nodes for both revenue and profit charts on default sample AND a 20-year dataset → 0 overlapping tick pairs.
2. **No horizontal overflow:** at 360px and 320px, for default sample AND a payload with 200-char unbroken `id`, `lender`, `unit`, director names → `document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1` and `window.scrollTo(500, window.scrollY)` leaves `window.scrollX === 0`.
3. **XSS safe in real DOM:** payload with `company`, `note`, `id`, `lender` containing `<script>window.__xss=1</script>`, `<img src=x onerror="window.__xss=1">`, `<svg onload="window.__xss=1">` → `window.__xss` is undefined/null, and `#root` contains 0 `<script>`, `<img>`, `svg[onload]`, `[onerror]`, and `a[href^="javascript:"]` elements.
4. **Identity & anchors:** `DUP` payload → 0 React console errors, all `[id^="issue-"]` attribute values unique.
5. **Error lifecycle:** bad paste `{bad json` → submit → upload valid JSON file → no error banner, new company rendered; pick same file twice → loads both times; `{}` → helpful error keeping prior view; `{"filings":[]}` → exactly 1 `"Back to the sample"` button visible.
6. **New features (`U1`–`U7`):**
   - `U1` chips: click each chip → `aria-pressed` true on active chip, visible card count matches chip count, unplaced card behavior matches spec, timeline badge anchor to a filtered-out (or page-2+) issue reveals it and scrolls to it.
   - `U2` toggle: clicking `As filed` changes `S1239` bar height & shows unverified note; hidden on dataset with 0 corrections; `Corrected` restores hatching (`url(#...)` reference resolves to an existing pattern id in DOM).
   - `U6` timeline filter: filters update counts/cards and show friendly empty-filter message when 0.
   - `U7` drag-drop & presets: simulate drop with `DataTransfer` containing a real `File` (valid JSON, >1 MB file, invalid JSON) → valid loads & clears errors, >1 MB shows too-large message, invalid JSON keeps prior view; click `"Clean sample"` and `"Messy sample"` buttons → proper states and `Download JSON` content matches loaded input.
   - `U4` & `U5` strips render on sample without overlap or overflow at 360px and 1280px; all new interactive buttons have height ≥ 44px and are keyboard reachable.
7. **Print (`U3`):** with Playwright, test both default state and state where `U1` filter is set to `Check` and `U6` filter is set to `Accounts only`, and `P3.1` pagination has multiple pages:
   - Use `page.emulateMedia({ media: 'print' })` AND if available `page.pdf({ path: 'tmp/client-brief-check.pdf', format: 'A4', printBackground: true })`.
   - Under `print` media, assert upload/paste form and filter chip groups are `display: none` (or not visible), charts are rendered (SVG bars present — not the Suspense fallback), table is visible, and every issue `<li>` card is `display !== 'none'` (so printing never drops filtered/paginated issues).
8. **5,000-record stress (`P3.1`):** load a 5,000-record JSON (<1 MB, half invalid) and measure:
   - load-to-rendered time `< 400 ms` (baseline was 2,459 ms — if 400 ms is too strict on your machine due to first-time parse overhead, report exact measured ms before vs after, aim as low as possible without regressing UX),
   - total DOM element count `< 5,000` (baseline 32,807),
   - `<li>` elements inside closed `<details>` === **0** (baseline 2,510),
   - longest unplaced ID text `< 600` chars,
   - `"Back to the sample"` recovers to default sample cleanly.

If Playwright / `agent-browser` is genuinely not available and cannot run in this environment, do not silently skip claiming they passed — run all logic/unit tests + production build and explicitly list which browser checks you could not execute and why.

## 6. Definition of Done (all phases)

Before reporting back, run one final clean pass and show real output:
- `npm test` — all tests pass (report exact before count 17 and final count).
- `npm run typecheck` — 0 errors.
- `npm run lint` — 0 errors/warnings (fix lint issues in code you touched; do not disable lint rules).
- `npm run build` — succeeds; verify chunk splitting after `P3.4` and report chunk sizes.
- `git status` — clean on `improvements` (only gitignored `tmp/` untracked/ignored). No commits on `main`, no pushes, no changes to `ai-chats/`, `src/data/filings.json`, or `src/data/expected_values.json`.

## 7. Final report format back to me

When done, reply with a concise structured report:
1. **Commits made on `improvements`** (`git log --oneline main..improvements` — wait: never assume `main..` fails if main exists; `git log --oneline main..improvements` is fine to READ, just never merge).
2. **Per-phase summary** mapping `P1.1`–`P1.9`, `P2.1`–`P2.6`, `P3.1`, `P3.3`–`P3.5` (and `P3.2` if attempted) → what you implemented and key files touched.
3. **Test & gate results:** exact test count, typecheck/lint/build status, chunk sizes before (590.62 kB) and after, browser check results (with measured numbers for overlap, overflow, stress render ms, DOM counts, print check). State honestly anything not run or skipped.
4. **Any deviations or test expectations updated** and exact reason why (e.g., intentional sample sentence-4 wording change from Phase 1 spec).
5. **Remaining human steps for me:** review `git diff main..improvements`, merge `improvements` → `main`, push & deploy Vercel, paste real live URL into `README.md`, export real `.md` AI transcripts & verify share links in Incognito (`tmp/phase-3-polish-submit.md` `P3.6`), record 5–10 min camera-on video (`P3.8`), and submit on `careers.filesure.in/project/send` before Thu 31 Dec 2026 11:59 PM IST.

Start now by reading the four spec files in `tmp/` and inspecting the baseline code.
=== PROMPT END ===
