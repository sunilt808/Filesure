# Phase 1 — Core Correctness, Mobile/Input Robustness & First Live Deploy

**Branch:** `improvements` (created from `2b1e022`; `main` stays untouched at `2b1e022` until Gate 1 passes).
**Time box:** ~3 hours (target done tonight, 30 Dec).
**Goal:** Eliminate every bug that produces wrong numbers/narratives or visibly breaks on phone, custom uploads, or duplicate IDs. Add regression tests. Ship a verified Phase 1 build to GitHub + Vercel so a **real live URL exists before midnight tonight**.

**Read first:** `tmp/improvements-plan.md` section 5 (Global Execution Guardrails). Never use `&&` in PowerShell. Do NOT touch `src/data/filings.json` or `src/data/expected_values.json`.

---

## P1.1 — Unique record identity (`uid`), correction keying & unique `issue.id`s
**Fixes:** `Q-H3`, `Q-H4` (prerequisite for `U1`, `U2`, `U6`).
**Files:** `src/logic/types.ts`, `src/logic/normalise.ts`, `src/logic/issues.ts`, `src/logic/story.ts`, `src/components/Timeline.tsx`, `src/components/Issues.tsx`, `src/components/RawList.tsx` (only where list keys/Maps use `filing.id`).

**Verified bugs being fixed:**
- `issues.ts:207` does `corrections.set(candidate.id, ...)` and `story.ts:181` does `corrections.get(filing.id)`. With 3 accounts rows sharing `id: "SAME"`, one unit correction marks **all 3 rows** as corrected (hatched bars, tooltip, footnote, timeline doubt).
- Duplicate `issue.id`s verified in browser for payload with `id: "DUP"`: 2 console React errors `Encountered two children with the same key ... validation-DUP-2020-21` (in `Timeline.tsx` and `Issues.tsx`), 2 DOM elements with `id="issue-validation-DUP-2020-21"`, 2 identical `"Check"` links.

**Change spec:**
1. Add `uid: string` to `NormalisedFiling` in `src/logic/types.ts`. Also add `uid: string` to `InvalidRecord` if it is easier to key invalid lists (or key invalid lists by `inputOrder`).
2. In `normaliseRecord` (`normalise.ts:93`), set `uid: \`r${index}\`` on the returned `NormalisedFiling` (`index` is input position — guaranteed unique per raw array entry). `normaliseFilings` passes index through already.
3. Replace `corrections` Map keys from `filing.id` to `filing.uid`:
   - `issues.ts:207`: `corrections.set(candidate.uid, ...)` (keep `UnitCorrection` fields intact).
   - `story.ts:181`: `corrections.get(filing.uid)`.
   - Check any other place reading `corrections` (e.g. `Issues` / `view.ts` / `Timeline.tsx` `doubtfulFilingIds`): anywhere a `Set` of "which filings are in doubt/corrected" is built, store `uid` in a separate set OR map back cleanly — if `doubtfulFilingIds` in `Timeline.tsx` compares against `filing.id` in `view.ts:27,33` (`conflictFilingIds.has(filing.id)`), make both sides use `uid` (pass `conflictUids` — rename parameter so it's explicit).
4. Guarantee **every `Issue.id` is globally unique** in `issues.ts` and `story.ts`:
   - `unit-outlier-...` (`issues.ts:219`): `unit-outlier-${candidate.uid}`
   - `revision-...` / `conflict-...`: already keyed by `fy` — verify unique per `fy`.
   - `duplicate-${rawId}` (~`issues.ts:80–100` / dedupe): key by `${rawId}-${group[0].uid}`.
   - `validation-${id}` (`issues.ts:297`): `validation-${record.uid}-${index}` (or `${record.uid}` — `uid` is already unique).
   - `loan-conflict-...` (`issues.ts:279`): `loan-conflict-${reg.uid}-${pay.uid}`.
   - `missing-accounts-${fy}`: unique by `fy` (Phase 3 groups ranges).
   - **Keep `issue.filingIds` as human-readable display IDs** (strings shown in UI); only `issue.id` (used in React `key` and `id="issue-${issue.id}"` anchors) uses `uid`.
   - Update `view.ts:72–77` `issueBadge` prefix checks — they use `startsWith('unit-outlier-')` etc., which still match the new prefixes. Confirm nothing else parses `issue.id` assuming old suffix format.
5. In `Timeline.tsx` (`issuesById` Map at ~line 10 and anchor links) and `Issues.tsx`: keep `<li>` React keys as `issue.id` (now unique) and article `id={`issue-${issue.id}`}` — verify no duplicate DOM IDs remain. Where `Timeline.tsx` maps `row.events`, key by `event.uid` (`Timeline.tsx:140` currently uses `${event.id}-${event.filedRaw}-${event.inputOrder}` — `event.uid` is cleaner).

**Acceptance tests (add to `src/logic/logic.test.ts`):**
- `corrections apply only to the specific filing uid when two filings share an id` — 3 accounts rows `id: "SAME"` across different FYs, one tiny unit outlier → only that FY's `YearRow.correction` is non-null; `Timeline` `correction` exists on 1 row.
- `issue ids and DOM anchors are unique with duplicate input ids` — run `buildStoryFromText` on a payload with duplicate `id: "DUP"` in different FYs + invalid unit record: assert `new Set(allIssueIds).size === allIssueIds.length` across ALL issues rendered on page (`issues` + `invalidRecords`-related issue objects, checking every list of `Issue` rendered).
- Browser check (Gate 1): load `DUP` repro through paste → **0 console errors**, all `[id^="issue-"]` unique, clicking `"Check"` badge in timeline scrolls to matching audit card.

---

## P1.2 — Upload / paste error lifecycle & JSON shape errors
**Fixes:** `Q-M1`, `Q-M2` (prerequisite for `U7`).
**Files:** `src/components/LoadData.tsx`, `src/App.tsx`, `src/logic/parse.ts` (and `src/logic/types.ts` only if `ParseResult` gains a field — keep `ParseResult` shape unchanged if possible).

**Verified bugs being fixed:**
- Paste `{bad json` → click Load JSON (shows invalid JSON error via App `error`). Then upload a **valid** `.json` file: banner STILL says `"That is not valid JSON... Your last good view is still on the page."` because `LoadData.tsx:31` `const shownError = error ?? fileError` prefers App `error` (which was never cleared), and `LoadData.tsx:21` early return leaves `input[type=file]` value unchanged (`"C:\\fakepath\\..."`), so re-selecting the same file doesn't fire `onChange`.
- `{}`, `{"company":"Acme","filing":[...]}`, `[]`, and whitespace-only input all render the **same** `"No filings found"` screen with **2 `"Back to the sample"` buttons** (one from `LoadData.tsx:63`, one from `App.tsx` empty state) and unmount all nav links + Download JSON.
- Bare array `[{...}]` is rejected with `"Expected a JSON object with a \"filings\" list."`

**Change spec:**
1. **Single error owner:** lift paste text OR add an `onErrorChange` callback so a new load attempt (paste submit OR file selection/drop) always clears stale errors on both sides before parsing:
   - Simplest minimal change: in `LoadData.tsx`, compute `shownError = fileError ?? error` (most recent local file error wins if set) AND clear `fileError` when `error` changes from an external action; cleaner: pass `error` and `clearError` from `App.tsx`, and in `handleFile` do `setFileError(null); clearError()` at the **start** of `handleFile` (before the `size > MAX_INPUT_BYTES` early return), and in paste `onClick` do `setFileError(null)` before `onLoad(paste)` (App's `handleLoad` already sets error on failure, clears on success — verify `App.tsx:33–43`).
2. **Always reset `<input type="file">`** in `handleFile` using `try { ... } finally { if (inputRef.current) inputRef.current.value = '' }` so picking the exact same file twice always triggers `change`. Note: resetting input value after reading `file.text()` is safe because `const file = input.files?.[0]` is captured first.
3. **Distinguish input shapes in `parseFilingsInput` (`parse.ts:7–52`)** with clear, specific `errors` messages (return `payload: null` for malformed shapes so user gets the top error banner **and** keeps their previous good view instead of losing nav):
   - Missing `filings` key (`obj.filings === undefined`, line 41): return `payload: null`, error `"No \"filings\" list found in this JSON. Expected { \"company\": ..., \"filings\": [...] }."` (do NOT treat `{}` or typo `"filing"` as an intentional empty dataset). Also if `(obj as Record<string, unknown>).filing` is an array, mention `"Did you mean \"filings\" (plural)?"`.
   - `filings: []` (explicit empty list, `[]` array, or empty/whitespace text): keep returning `{ payload: { filings: [] }, errors: [] }` → this is the genuine `"No filings"` state.
   - Bare non-empty array (`Array.isArray(value)` and `value.length > 0`): accept it as `{ filings: value }` (5-line convenience; bare `[]` returns `{ filings: [] }`).
   - Non-object / `null` / number: keep `"Expected a JSON object with a \"filings\" list."`.
4. **One Back button & preserved nav on empty state:**
   - In `App.tsx` empty state (`!story.hasFilings` block around lines 98–114), render a single `"Back to the sample"` button (call `handleReset`) and hide the duplicate Back button inside `LoadData` when `!story.hasFilings` — pass a prop like `compact` / `showReset={story.hasFilings}` to `LoadData`, OR simply remove the Back button from `App.tsx`'s empty block and keep `LoadData`'s. Result: exactly **1** Back button visible.
   - Keep the nav header (logo + Download) visible on the empty state so the page chrome doesn't jump: move `<nav>` outside `{story.hasFilings && ...}` (or render nav unconditionally — Download button already only makes sense with data, so hide just the Download button via `{story.hasFilings && ...}` while keeping nav links, and for nav links that point to missing `#` sections either hide those links when `!story.hasFilings` or keep only Story/Data links present). Simplest clean result: render header/nav always; hide Download button when `!story.hasFilings`; hide section nav links that don't exist on the empty screen (or point them back to sample). Acceptance criterion: 1 Back button, no dangling `#anchor` nav links.

**Acceptance tests:**
- `parseFilingsInput` unit tests: `{}` → `payload: null` with specific message; `{"filing":[...]}` → message mentions `"filings"` typo hint; `{"filings":[]}` → `payload` non-null, `errors: []`; whitespace → `errors: []`; bare `[{...}]` → accepted; `null`/`42`/`{"filings":{}}` → clear existing messages preserved.
- Browser: bad paste → upload valid file shows **no error banner** and updates company name; re-upload same file twice in a row triggers load both times; `{"company":"Acme"}` shows error banner + keeps last good view; `{"filings":[]}` shows `"No filings"` state with exactly **1** `"Back to the sample"` button.

---

## P1.3 — Form classifier (`formKind`) for MCA codes & canonical kinds
**Fixes:** `Q-H7` (form half), `Q-ARCH` (scattered form matching). **Prerequisite for `U4`, `U5`, `U6`.**
**Files:** `src/logic/types.ts`, `src/logic/normalise.ts`, `src/logic/issues.ts`, `src/logic/view.ts`, `src/components/Timeline.tsx` (only if it branches on `form`).

**Verified bugs being fixed:**
- `normalise.ts:137` uses `form.toLowerCase().includes('account')`; `issues.ts` checks `/loan/i`, `/annual return/i`, exact strings. Real MCA form codes fail:
  - `form: "AOC-4"` with revenue `500` lakh → year `status: "missing"`, summary says `"There are no accounts in this file..."`.
  - `MGT-7` / `MGT-7A` (annual returns) not counted for `annual-return-coverage`.
  - `CHG-1` (charge/loan creation) and `CHG-4` (charge satisfaction/repayment) not counted as loans.

**Change spec:**
1. Add to `src/logic/types.ts`:
   ```ts
   export type FormKind =
     | 'accounts'
     | 'annual-return'
     | 'loan-registered'
     | 'loan-repaid'
     | 'incorporation'
     | 'share-allotment'
     | 'director-joined'
     | 'director-left'
     | 'other'
   ```
   Add `kind: FormKind` to `NormalisedFiling` (keep `form: string` unchanged for display).
2. Add `export function classifyForm(form: string): FormKind` in `normalise.ts`:
   - Normalize `s = form.trim().toLowerCase()`.
   - `accounts`: `/^aoc[-\s]?4\b/.test(s)` (covers `AOC-4`, `AOC-4 XBRL`, `AOC-4 CFS`, `AOC-4-NBFC`) OR `s.includes('account')` and NOT `s.includes('non-account')`.
   - `annual-return`: `/^mgt[-\s]?7a?\b/.test(s)` OR `s.includes('annual return')`.
   - `loan-registered`: `/^chg[-\s]?1\b/.test(s)` OR `/loan/ and (/register|creation|avail|taken|sanction/)` — for plain `"Loan registered"` matches; also `s.includes('loan') && (s.includes('register') || s.includes('creat'))`. Fallback if `s.includes('loan')` and neither repaid nor registered keyword: `'other'` (do not guess).
   - `loan-repaid`: `/^chg[-\s]?4\b/.test(s)` OR `s.includes('loan') && (/repaid|repayment|closed|satisf|paid/.test(s))` (also `/^chg[-\s]?4/`).
   - `incorporation`: `s.includes('incorporat')` (and not `'non-incorporat'` — unlikely).
   - `share-allotment`: `s.includes('allot')` or `/^pas[-\s]?3\b/` (PAS-3 is allotment return — safe bonus).
   - `director-joined`: `s.includes('director') && /(join|appoint)/.test(s)`.
   - `director-left`: `s.includes('director') && /(left|resign|cess|retire)/.test(s)` — check `director-left` before generic director handling.
3. Replace `isAccountsFiling` in `normalise.ts` and `issues.ts` with `filing.kind === 'accounts'` (keep exported `isAccountsFiling` as a thin wrapper if imported by tests — check with `grep` first).
4. In `view.ts:35` `describeEvent`, switch on `filing.kind` instead of `filing.form` strings (so `AOC-4`/`MGT-7`/`CHG-1` get proper descriptions: for `'accounts'` default to `describeEvent` accounts summary or `Accounts (${filing.form}) filed on ...`; update `switch` cases to `'incorporation'`, `'share-allotment'`, `'loan-registered'`, `'loan-repaid'`, `'director-left'`, `'director-joined'`, `'annual-return'`, and `default` returns `${filing.form} filed on ${formatShortDate(filing.filed)}.`). For `accounts` events in `describeEvent`, add case `'accounts'`: return `` `Accounts filed on ${formatShortDate(filing.filed)} (${filing.form}).` `` so timeline event lists for accounts years read naturally.
5. Update `issues.ts` checks:
   - `annual-return-coverage` (`issues.ts:351–363`): count filings with `kind === 'annual-return'` (hedged wording stays unchanged — it is already well-written).
   - `detectLoanConflicts` → see `P1.6` (`loans.ts`) which uses `kind === 'loan-registered'` and `kind === 'loan-repaid'`.

**Acceptance tests:** `AOC-4` with revenue counts as accounts (`hasAccounts` true); `MGT-7` and `MGT-7A` count for annual-return coverage; `CHG-1` / `CHG-4` recognized as loan-registered / loan-repaid; `"Loan repaid"` and `"Loan registered"` unchanged.

---

## P1.4 — Financial-year parsing & accounts FY derivation + bad-date record handling
**Fixes:** `Q-H7` (FY & invalid rule halves).
**Files:** `src/logic/normalise.ts`, `src/logic/issues.ts` (`detectValidationIssues` handling text), `src/components/Timeline.tsx` or `DataTable`/`Summary` (only if surfacing derived-FY marker — minimal UI change).

**Verified bugs being fixed (repro results):**
1. Accounts missing `financial_year` gets FY from filing year start (`normalise.ts:117–119`): `S1129` filed `2021-01-12` derives `2020-21` though accounts are for `2019-20`.
   - **Verified formula that matches 100% of sample accounts filings:** for FY-2020 (`2020-21`) Indian accounts are filed in FY `2020-21` (Apr 2020–Mar 2021) or later. Accounts period start year = `(filedMonth >= 4 ? filedYear - 1 : filedYear - 2)`.
     - Filed `2017-10-28` (Oct, month 10 ≥ 4) → `2017 - 1 = 2016` → `2016-17` (sample actual `2016-17` ✓).
     - Filed `2021-01-12` (Jan, month 1 < 4) → `2021 - 2 = 2019` → `2019-20` (sample actual `2019-20` ✓).
     - Filed `2025-10-30` → `2024-25` ✓. All 8 sample accounts rows match this formula.
2. `financial_year: "2020-2021"` or `"   "` fails regex (`isValidFinancialYear`, `normalise.ts:61`), and `"   "` passes `fyField !== ''` check (`:117`) so FY stays `null` → record marked unplaced despite valid `filed` and valid id.
3. `normalise.ts:130` invalid condition is `reasons.length > 0 && (!id || !financialYear)`. Record `{id:"BADF", form:"Accounts", financial_year:"2021-22", filed:"not-a-date", revenue:10, profit:1, unit:"lakhs"}` stays in `filings` with `financialYear: "2021-22"` and **`revenue` ₹10.0 L plotted in chart/table**, while `validation` issue `handling` (`issues.ts:302`) claims `"figures that cannot be read safely are left blank rather than treated as zero"`. Its invalid date (`filed: ''`) also sorts weirdly.

**Change spec:**
1. **Normalize `financial_year`** before validation:
   - Convert to trimmed string `fyRaw`. If `/^\d{4}-\d{2}$/.test(fyRaw)` and `(start+1)%100 === end%100` → keep.
   - If `/^(\d{4})-(\d{4})$/.exec(fyRaw)` (e.g. `"2020-2021"`): accept only if `(s1 + 1) % 100 === s2 % 100`, normalize to `${s1}-${String((s1+1)%100).padStart(2,'0')}`.
   - Treat whitespace-only `fyField` (`typeof fyField === 'string' && fyField.trim() === ''`) as missing (same as `''` at line 117).
2. **Derive FY for `kind === 'accounts'`** when normalized FY is missing/unusable AND `parsedDate` exists:
   - Compute `[year, month]` from `parsedDate.iso` (`year = Number(slice(0,4))`, `month = Number(slice(5,7))`), `start = month >= 4 ? year - 1 : year - 2`, `fy = ${start}-${String((start+1)%100).padStart(2,'0')}`.
   - Set `fyDerived: true` on `NormalisedFiling` (add optional `fyDerived?: boolean` to type) so UI/audit knows FY was estimated from filing date.
   - Push a `medium` issue (or append to existing context note) once per run if any accounts row has `fyDerived`: e.g. id `derived-fy-note`, `filingIds` of those `uid`/ids, `handling`: `"financial_year was missing or unreadable on these accounts filings. FY was estimated from filing date assuming a 31 March year-end (a filing in FY Y is treated as accounts for FY Y−1) — verify against the actual balance sheet."` Keep `issues` badge `Check`.
3. **Bad `filed` date on an accounts/financial record:** a record whose `filed` cannot be parsed must **not** feed revenue/profit charts or YoY as a normal dated filing.
   - Cleanest minimal change keeping table honesty: extend the `normalise.ts:130` rule so a record with unparseable `filed` (`!parsedDate`) is treated as `invalid` (unplaced) **regardless of whether FY and id exist**, with reason `` `unrecognised filing date "${filedRaw || 'none'}"` ``. This makes `"figures ... cannot be placed safely"` true, removes `BADF` from chart/table series, and matches the existing `"Unplaced records"` UI card (which already lists `reasons` + raw id). Check `InvalidRecord` shape in `types.ts` and store `raw` + `reasons` as existing invalid path does (read lines 150–190 of `normalise.ts` to reuse exact structure). Also update `issues.ts:302` `validation` handling copy to match actual behavior for remaining `validation` issues: e.g. `` `${reasons.length} field issue(s) noted above. Records missing a filing ID, readable FY, or valid filing date are listed under Unplaced records below; known non-critical issues stay on the timeline with a note.` `` — or tailor `handling` per issue type so copy never overpromises. Simplest truthful `handling`: `"Review the listed fields against the original MCA PDF. Nothing is converted to zero to hide a problem; records with an unreadable filing ID, financial year, or filing date are moved to Unplaced records."`

**Acceptance tests:**
- All 8 sample `Accounts` rows get the exact same `financialYear` as `filings.json` (assert against `src/data/filings.json` `financial_year` values — unchanged).
- Accounts filed `2021-01-12` without `financial_year` → `2019-20` with `fyDerived: true` (NOT `2020-21`).
- `financial_year: "2020-2021"` → `"2020-21"`; `"   "` treated as missing (derived for accounts or unplaced for non-accounts).
- `BADF` (`filed: "not-a-date"`, FY `2021-22`, revenue 10) is in `story.invalidRecords`, **not** in `story.years` accounts or chart series.
- Existing 17 tests in `logic.test.ts` still pass (update any test that explicitly asserted the old `!id || !financialYear` rule only if its assertion contradicts the spec above — inspect it first and explain why).

---

## P1.5 — Summary truthfulness, revision handling & tiny-amount formatting
**Fixes:** `Q-H2`, `Q-M3` (summary copy items), `Q-H5`, `Q-H2` KPI mismatch.
**Files:** `src/logic/story.ts`, `src/logic/types.ts` (`StorySummary`), `src/components/Summary.tsx`, `src/App.tsx` (pass `isCustom` if needed — `App.tsx` already tracks custom vs sample via `isCustom` state, check name), `src/logic/issues.ts` (`resolveAccountsByFy` + `resolveFilings` revision text ordering), `src/logic/format.ts` (`formatLakh`).

### A. Summary counts, overlap, plurals (`Q-H2`)
Verified on default sample: 4th sentence is `"9 things to check in the data: 1 year of accounts is missing (FY 2020-21); 1 year's unit looks wrong and was corrected; 3 high-priority items to check."` — missing year (`missing-accounts-2020-21`) and unit correction (`unit-outlier-S1239`) ARE 2 of the 3 high-priority issues, so they are double counted (`1+1+3 = 5` inside "9 things") and the 2 medium + 4 low issues are never accounted for.
Also verified:
- 2 unit corrections → `"2 years' units look wrong and was corrected"` (grammar).
- 1 unplaced + 1 medium `validation` issue → summary says `"2 things to check in the data: 1 record could not be placed."` (lists 1 of 2); `THINGS TO CHECK` KPI shows `2` with sublabel `"0 high priority"` while top border is red and Data audit shows red `"High priority"` card for unplaced records.
- `"0 data notes below."` or `"1 data note below."` appears when `checks` is empty (`Summary.tsx` renders note line unconditionally).

**Change spec (`story.ts:100–138` and `Summary.tsx` KPI sublabel):**
1. Add `highIssueCount: number` to `StorySummary` (`types.ts`) and return `highIssueCount: highIssues.length + invalidRecords.length` from `buildSummary` (`story.ts`) — matches the red `"High priority"` badge shown on unplaced records and red summary border.
2. In `Summary.tsx` (`THINGS TO CHECK` card sublabel around line 114): show `${summary.highIssueCount} high priority` (when `highIssueCount === 0` and `summary.issueCount > 0`, show `"all medium / low"` or `"0 high priority"` — with consistent counts it's no longer contradictory).
3. Replace the `checks` / `totalChecks` sentence (`story.ts:100–125`) with **mutually exclusive, exhaustive buckets** that always sum to `issueCount` (where `issueCount = allIssues.length + invalidRecords.length` — keep `issueCount` consistent with `THINGS TO CHECK` number):
   - Let `highCount = highIssues.length + invalidRecords.length` and `otherCount = issueCount - highCount` (medium + low issues).
   - If `issueCount === 0`: omit the 4th sentence entirely (return `''` and filter out empty strings in the summary sentences array — check how `Summary.tsx` joins or maps `summary.sentences`).
   - If `issueCount > 0`:
     - Compose a short specific clause ONLY from non-overlapping facts if desired, or keep it clean and verifiable:
       `` `${issueCount} ${issueCount === 1 ? 'thing' : 'things'} to check in the data: ${highCount} high priority${highCount === 1 ? '' : ''} and ${otherCount} ${otherCount === 1 ? 'other note' : 'other notes'}.` `` — handle singular grammar cleanly:
       - helper `plural(n, singular, pluralForm)` for `high-priority item`/`high-priority items` and `other note`/`other notes`.
       - Example outputs: sample → `"9 things to check in the data: 3 high-priority items and 6 other notes."`; InvalidOnlyCo (`1 unplaced + 1 medium`) → `"2 things to check in the data: 1 high-priority item and 1 other note."`; `issueCount === 1` → `"1 thing to check in the data: 1 high-priority item."` (omit `"and 0 other notes"` whenever `otherCount === 0`, and omit the high clause when `highCount === 0` → `"1 thing to check in the data: 1 other note."`).
   - Result: numbers in sentence always add up to `issueCount`, no double counting, correct singular/plural.

### B. Custom vs sample copy & 1-year span (`Q-M3`)
1. `"Made-up company and figures for this project."` (`Summary.tsx:26`):
   - Sample JSON already includes its own `note` (verified `filings.json` has `note`). The `Made-up...` string is only the **fallback** when `note` is missing, so uploaded files without `note` wrongly get labeled made-up.
   - Fix: pass `isCustom: boolean` to `<Summary>` from `App.tsx` (true when user loaded custom JSON, false for built-in sample). Fallback text: `isCustom ? 'Figures from your uploaded JSON (not independently verified).'` : `'Made-up company and figures for this project.'`
2. Span label (`Summary.tsx:30`):
   - When `firstFy === lastFy` (1 year): render `` `FY ${firstFy} (1 financial year)` `` (or `${firstFy.split('-')[0]}`? Keep `FY 2022-23` style consistent: `` `FY ${summary.firstFy} (1 financial year)` `` — use exact summary field names from `Summary.tsx:30`).
   - Multi-year: keep `` `FY ${first} to FY ${last} (${n} financial years)` ``.

### C. Revenue growth wording & null revenue (`story.ts:68, 88–97`)
Verified: revenue `500 → 600` (+20%) says `"Growth was uneven: revenue jumped 20.0% in FY 2023-24."` and `"0 data notes below."`.
Change spec in `story.ts:88–97`:
- Only say `"Growth was uneven"` when there is both a notable positive change and a decline in different years (i.e., `biggestDrop.yoy < 0 && biggestJump.yoy > 0` across ≥2 YoY intervals, or ≥2 negative changes separated by positive — simple rule: `hasNegativeYoy && hasPositiveYoy` where `hasNegativeYoy` = some `yoyRevenuePct < -5`, `hasPositiveYoy` = some `yoyRevenuePct > 20`).
- Otherwise for single largest jump:
  - if `biggestJump.yoy >= 50` → `"Revenue jumped ${pct} in FY ${fy}."`
  - if `biggestJump.yoy > 0` → `"Revenue grew by ${pct} in FY ${fy}."` (say `"by"` when positive so `"by 20.0%"` is grammatical).
- Also add that note line under KPIs/summary **only when non-empty**: compute `noteLine` (`"${checks.length} data ${checks.length === 1 ? 'note' : 'notes'} below."` etc.) and render `{noteLine && <p ...>{noteLine}</p>}` in `Summary.tsx` — never render `"0 data notes below."` when there are no low-severity notes.
- Null revenue (`story.ts:68` `revenue reached —`): when `latest.revenueLakh === null`, write `` `Latest reported figures are for FY ${latest.fy}, but revenue is not stated for that year.` `` instead of interpolating `—`.

### D. Part-year `+423.9%` context (`Q-M3` — `02_data_audit.md` requirement)
Sample `S1042` FY `2017-18` shows `+423.9%` (or computed jump) off `2016-17` which is a part year (incorporated `11 Jul 2016`). `partYearNote` already exists (`story.ts:59–66`) for sentence 1, but sentence 3's jump % and table/timeline don't mention it.
Change spec:
- Add `partYearFy: string | null` (or reuse a boolean helper) to `StorySummary` / `Story` — e.g. compute `partYearFy` as the `fy` where `partYearNote` applies (`2016-17`). A jump out of a part-year FY is `row.fy` immediately following `partYearFy` (check `row.yoyRevenuePct !== null` and previous year's `fy === partYearFy`).
- In sentence 3's jump clause: append `` (FY ${partYearFy} was a part year, so this jump is against a part-year base) `` when `biggestJump` is computed off `partYearFy`.
- Under the charts table / footnote area (`Charts.tsx` footnotes) and in Timeline row for that next FY (`Timeline.tsx:126` `Revenue change` line): append a short asterisk note ` * against part-year FY 2016-17` and explain `*` once in footnotes. Keep implementation small: export `partYearFy` on `Story` (or `StorySummary`) and use in those 3 places.

### E. Revision logic & post-correction numbers (`Q-H5`) + tiny amounts
Verified bugs (`issues.ts:109–145, 369–372`):
- `/revised/i` matches `"not revised"`.
- 2 filings both marked `"Revised"` fall into `else` branch and say `"with no 'Revised' note."` — false statement.
- Revision `handling` (`:133`) is built inside `resolveAccountsByFy` **before** `correctUnitOutliers` runs (`resolveFilings` lines 371–372), so card says `"Used the revised R2 (₹0.0 L revenue, ₹0.0 L profit); ... change: −₹120.0 L revenue, −₹12.0 L profit."` while table and unit card show ₹130 L / ₹13 L.
- `formatLakh` rounds `<0.05` L non-zero values to `₹0.0 L` (so tiny non-zero revenues display identically to zero).

Change spec:
1. Revision predicate: `const hasRevisionNote = (n: string | null) => !!n && !/\bnot\s+revised\b/i.test(n) && /\brevis(ed|ion)\b/i.test(n)` — export for tests.
2. Winner selection in `resolveAccountsByFy`:
   - If `revised.length === 1`: prefer that revised filing unless another non-revised filing has a **strictly later `filed`** date — keep existing winner rule if documented, just fix wording when two are revised.
   - If `revised.length >= 2`: pick latest `filed` among `revised` (tie-break by input order/uid deterministically) and use message `` `${fy} has ${group.length} accounts filings with more than one marked Revised — used the latest filed (${winnerId}). Confirm against MCA records.` `` (never say `"with no 'Revised' note"`).
3. **Post-correction numbers in revision `handling`:** refactor so revision `Issue` messages are assembled **after** `correctUnitOutliers`:
   - Let `resolveAccountsByFy` return `{ accounts, revisions: Array<{ fy, winnerUid, winnerId, supersededIds, reasonKind }>, issues }` where the `revision-*` / `conflict-*` issues have placeholder `handling`, then in `resolveFilings` after `correctUnitOutliers` (line 372) fill each revision issue's `handling` using the **final `accounts` entry for that `fy`** (`winner.revenueLakh` / `winner.profitLakh` already unit-corrected!) vs the chosen superseded revenue/profit (also converted from `revenueLakh` — for the outlier candidate `correctUnitOutliers` corrected it, so compare using pre-correction original for the delta of unit correction separately, and for revision comparison compare post-correction numbers of both rows). Cleanest implementation: compute revision comparison from `correctedAccountFor(fy)` for winner and look up loser in corrected pool before selecting winner — simplest practical approach: run `correctUnitOutliers` per group **before** choosing winner inside `resolveFilings` only on accounts? Careful not to double-apply corrections: keep it simple and deterministic — compute `winner` selection in `resolveAccountsByFy` as today, and store `loser` references (or `loserUid`s) on the revision issue metadata internally (or re-find loser filings in `filings` by `filingIds`), then after `correctUnitOutliers` run a `buildRevisionHandling(winnerPostCorrection, losersPreOrPost)` formatter using `corrections` map by `uid` so numbers equal `story.years` values for `winner` and raw lakh equivalents for losers. Ensure text never contradicts table/timeline for `winner`.
4. `formatLakh` tiny values (`src/logic/format.ts`): keep normal rounding for normal values, but when `value !== 0 && Math.abs(value) < 0.05` return `'< ₹0.1 L'` (or with sign `'−< ₹0.1 L'`? Use `'-< ₹0.1 L'` cleanly or `'below ₹0.1 L'` — simplest: for `abs < 0.05` non-zero return `'under ₹0.1 L'` / `'negative under ₹0.1 L'`, or allow `formatLakh` to use 2 decimals when `abs < 1` — **recommend:** when `0 < abs(value) < 1`, format with `maximumFractionDigits: 2` so `0.03` → `₹0.03 L` and `0.004` → `< ₹0.01 L`). Pick: `0 < abs < 0.01` → `'< ₹0.01 L'`, `0.01 <= abs < 1` → 2-decimal `formatLakh` so non-zero amounts never display `₹0.0 L`. Check `formatLakh` signature options (`formatLakh(value, decimals?)` used at `issues.ts:223` with `2`) — add `minDecimals` or handle inside default call without breaking existing 2-decimal call.

**Acceptance tests:**
- Summary `sentences.join(' ')` on sample contains `"9 things to check in the data: 3 high-priority items and 6 other notes."`, no `"data notes below"` line when checks empty, `highIssueCount === 3`.
- InvalidOnlyCo (`1 invalid + 1 medium`): sentence says `"2 things to check"` and `highIssueCount === 1`.
- `id: SAME` style 2 unit corrections never produce `"and was corrected"` mismatch.
- `"not revised"` note does NOT trigger revision selection; two `"Revised"` notes do NOT produce `"with no \"Revised\" note"`.
- Revision issue `handling` numbers equal the final corrected `YearRow` numbers for the chosen winner.
- `formatLakh(0.02)` does NOT equal `'₹0.0 L'`.
- `isCustom: true` + no `note` → does NOT contain `"Made-up"`; 1-year company renders `"(1 financial year)"` and no `"to FY <same>"`.

---

## P1.6 — Shared loan pairing module (`src/logic/loans.ts`) & loan-conflict fixes
**Fixes:** `Q-H6`. **Prerequisite for `U5` (Phase 2 Item `P2.1`).**
**Files:** **create `src/logic/loans.ts`** (pure logic module), `src/logic/issues.ts` (`detectLoanConflicts` delegates to it), `src/logic/view.ts` / `src/logic/format.ts` (amount formatting reuse), `src/logic/logic.test.ts`.

**Verified bugs being fixed:**
- `issues.ts:267–269` `sameLender` compares `a.lender.toLowerCase() === b.lender.toLowerCase()` — no `.trim()` (so `"ICICI Bank "` never matches `"ICICI Bank"` — false negative) and no amount check (so loan `P1` for ₹50 L and separate loan `L2` for ₹50 L from HDFC Bank — where `P1` was repaid before `L2` even existed — produce false **high** conflict `"P1 ... is dated before L2 ... for the same loan from HDFC Bank (₹0.5 crore)"`).
- Amount formatting `(amountInr / 10_000_000).toFixed(1)` (`:276`) prints `₹0.0 crore` for ₹1,00,000 (1 lakh).

**Change spec in new `src/logic/loans.ts`:**
1. Export:
   - `normalizeLender(raw: unknown): string` → `String(raw ?? '').trim().toLowerCase().replace(/\s+/g, ' ')`.
   - `formatInrCompact(amountInr: number | null): string` → if `amountInr === null` return `'amount not stated'`; if `abs >= 10_000_000` (1 crore+) return `₹${(amountInr/10_000_000).toFixed(2).replace(/\.00$/,'')} crore` (never `0.0`); else if `abs >= 100_000` return `₹${(amountInr/100_000).toFixed(1).replace(/\.0$/,'')} lakh`; else `formatInr(amountInr)` (reuse `formatInr` from `./format` for Indian comma grouping).
   - Export types:
     ```ts
     export interface LoanPairResult {
       registrations: NormalisedFiling[] // sorted by parsed date (filed), then uid
       pairs: Array<{
         registration: NormalisedFiling
         repayment: NormalisedFiling | null // matched repayment, if any
         conflict: boolean                  // repayment date < registration date or no prior open match
         reason: string
       }>
       unmatchedRepayments: NormalisedFiling[] // repayments with no open prior registration from same lender+amount
     }
     ```
   - `export function pairLoans(filings: NormalisedFiling[]): LoanPairResult`:
     - Consider filings where `kind === 'loan-registered'` (`loan-registered`) or `kind === 'loan-repaid'` (`loan-repaid`) with non-empty `filed` ISO date.
     - Group by key `` `${normalizeLender(f.lender)}|${amountInr ?? 'na'}` `` — **require exact normalized lender match** (when lender missing, only pair with other missing-lender filings of identical amount and note lender not stated).
     - Within each group, process events in **date order** using a **FIFO queue of open registrations**:
       - Registration → push to open queue, add `{ registration, repayment: null, conflict: false, reason: '' }` to `pairs` (track index so matched repayment fills it).
       - Repayment:
         - If open queue non-empty → shift the **earliest open** registration (FIFO) and attach this repayment. Since we processed in ascending date order, `repayment.filed >= registration.filed` automatically holds for properly ordered pairs.
         - If open queue is **empty** (no prior open registration from this lender+amount to repay):
           - This is either an out-of-order/erroneous repayment date (repayment filed before its registration) OR a repayment for a loan registered outside this dataset. Look ahead: is there a **later** unmatched registration from this same lender+amount in the group? If yes, do **NOT** silently pair it as normal — record that repayment on that specific registration pairing flagged `conflict: true`, `reason: 'Repayment is dated before loan registration for the same lender and amount'` (or keep `unmatchedRepayments` for those with no registration at all). Cleanest deterministic rule so one late repayment doesn't create N×M conflicts:
             - If there exists an unmatched future registration in this group whose date > repayment date, match to the **nearest next** such registration and mark that pair `conflict: true` (date conflict) — consumes 1 registration, so no N×M explosion.
             - If there is NO future unmatched registration in this group → push to `unmatchedRepayments` (do **not** create a high-priority "same loan" conflict just because a company took another loan later! This eliminates the false-positive verified bug while still surfacing truly anomalous orphan repayments as a low/medium data note if you want — keep `unmatchedRepayments` available for `U5` status strip, and in `issues.ts` emit at most one grouped medium `loan-orphan-repayment` note if non-empty with clear hedged text `"Repayment(s) found without a matching earlier loan registration in this file (could be a loan from before this dataset or a date typo)."` — **severity medium**, not high, because it may simply be outside dataset window).
       - Sort output deterministically by `registration.filed` then `uid`.
2. In `issues.ts`, replace `detectLoanConflicts` internals (`:258–289`) to call `pairLoans(filings)`:
   - Emit **one `high` issue per conflicting pair** (1:1, never N×M), `id: \`loan-conflict-${pair.registration.uid}-${pair.repayment!.uid}\``, `filingIds: [pair.registration.id, pair.repayment!.id]`, `message` using `formatInrCompact(amountInr)` and `pair.reason` (e.g. `` `${pair.repayment!.id} (loan repayment of ${fmt}, ${lenderLabel}) is dated ${dateB} — before ${pair.registration!.id} (loan registered ${dateA}) for the same lender and amount.` `` — keep concise & readable), `handling`: `"Check charge creation (CHG-1) and satisfaction (CHG-4) dates on MCA — a transposition in dates is common."`
   - Emit at most **one `medium`** issue `loan-orphan-repayment` if `unmatchedRepayments.length > 0` (never high).
   - Keep export signature of `detectLoanConflicts(filings)` returning `Issue[]` so `resolveFilings` / tests imports don't break.

**Acceptance tests:**
- Two separate HDFC loans (loan 1 reg Jan 2020, repaid Dec 2020; loan 2 reg Mar 2021, repaid Dec 2021) → **0** `loan-conflict` issues, 0 orphan notes; `pairLoans` returns 2 non-conflicting pairs both `Repaid` candidates.
- `"ICICI Bank "` trailing space repayment vs `"ICICI Bank"` registration with repayment before reg date → 1 conflict issue, correct compact amount (`₹50 lakh` or `₹0.5 crore`, never `₹0.0 crore` for ₹1 lakh).
- 1 repayment before 3 separate later registrations → at most 1 conflict pair (paired with nearest next), remaining 2 stay open, NOT 3 conflicts.
- Sample `filings.json` loan pair (`loan-conflict-S1190-S1102` or sample's expected loan conflict): check sample `filings.json` loan IDs and assert `logic.test.ts` sample expectations still hold (read existing test first — do not break intended sample conflict `S1190`/`S1102`!).

---

## P1.7 — Long-string wrapping & horizontal overflow at 360px / 320px
**Fixes:** `Q-M4`.
**Files:** `src/index.css`, `src/components/Timeline.tsx`, `src/components/Issues.tsx`, `src/components/RawList.tsx`, `src/components/Summary.tsx` (check `h1` already has `break-words` — ensure flex container allows it).

**Verified bug:** With 200-char unbroken strings for `id`, `lender`, `unit` at 360px viewport (`clientWidth` 345), `documentElement.scrollWidth` becomes **4022**, `body.scrollWidth` **4022**, and `window.scrollTo(300, y)` yields `window.scrollX === 300` — the whole page pans sideways. Offenders measured:
- `Timeline.tsx:141` `<span className="shrink-0 font-medium text-accent">{event.id}</span>` (`right: 2068`, `shrink-0` prevents shrinking).
- `Timeline.tsx:142` `<span className="break-words text-ink">` (`right: 4022` — `break-words`/`overflow-wrap: break-word` does not break inside a flex item whose default `min-width: auto` keeps min-content width huge).
- `RawList.tsx:99` `<span className="font-semibold text-accent">{...id}</span>` (`right: 2060`), plus `RawList.tsx:110,121` `break-words` spans.
- `Issues.tsx:71–74` `break-words` paragraphs (`message` / `handling` — flex children without `min-w-0`).

**Change spec:**
1. `src/index.css`: change body overflow guard to cover root element too:
   ```css
   html, body {
     overflow-x: clip;
   }
   ```
   (Note: `overflow-x: clip` — unlike `overflow-x: hidden` — does NOT create a scroll container, so sticky nav `position: sticky` and `scroll-margin-top` anchor scrolling keep working! If browser compat needed fallback keep `overflow-x: hidden` on `html` only after testing sticky nav; `clip` is supported in all modern Chrome/Edge/Firefox/Safari.) Do not rely on `overflow-x` alone — still fix wrapping below so text doesn't get clipped off-screen.
2. `Timeline.tsx:140–145`:
   - `<li className="flex flex-wrap gap-2">` (or `flex items-baseline gap-2` with inner span `min-w-0 flex-1 [overflow-wrap:anywhere]`).
   - ID span: `min-w-0 max-w-full break-all font-medium text-accent` (remove `shrink-0`; use `break-all` for IDs so 200-char IDs wrap inside card rather than pushing text).
   - Description span: `min-w-0 flex-1 [overflow-wrap:anywhere] text-ink` (and add `[&_span]:[overflow-wrap:anywhere]` or plain wrapper where needed).
3. `RawList.tsx`: add `min-w-0` to flex children wrapping key/value rows; use `break-all` on IDs (`:99`) and `[overflow-wrap:anywhere]` on key names and values (`:110, :121, :139` — ensure `<pre>` blocks also have `max-w-full overflow-x-auto whitespace-pre-wrap break-all` or `overflow-x-auto` confined inside card so only inner `<pre>` scrolls, never the page).
4. `Issues.tsx`: add `min-w-0` on flex containers/cards and `[overflow-wrap:anywhere]` (or `break-words` + `min-w-0`) on `message`, `handling`, unplaced ID paragraph (`:36`), and `filingIds` chips (`flex-wrap` already present — add `min-w-0 break-all` on long ID chips so 200-char ID chips wrap internally).

**Acceptance test (browser at 360px and 320px):** Load payload with 200-char `id`, `lender`, `unit`, `directors` strings → `document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1` and `window.scrollTo(500, window.scrollY)` leaves `window.scrollX === 0`. Also re-check **default sample** at 360px has zero overflow.

---

## P1.8 — Mobile chart X-axis ticks, chart window/footnotes, SVG hatch IDs & nav tap targets
**Fixes:** `Q-H8`, `Q-M6`, `Q-L1`, nav part of `Q-L2`. **Prerequisite for `U2` (Phase 2 Item `P2.4`).**
**Files:** `src/components/Charts.tsx`, `src/components/Timeline.tsx` (`sm:` badge target), `src/App.tsx` (nav links/Download heights).

**Verified bugs being fixed:**
- `Charts.tsx:105` `tickInterval = visible.length > 12 ? 'preserveStartEnd' : 0`:
  - At 360px viewport (`clientWidth` 345) with 9 years (`<= 12` → `interval={0}`): **8 overlapping label pairs per chart** (`16-17`/`17-18` overlap 5px, `23-24`/`24-25` 10px — pixel ASCII confirmed touching digits).
  - At 20 years (`preserveStartEnd`): **15 ticks** still crowd mobile.
- 20-year input: initial table shows last 15 rows (`2010-11`..`2024-25`) with caption `"The numbers in a table"` (no mention 5 earlier years hidden).
- `ChartFootnotes` filters corrections from `story.years` instead of `visible`, producing verbatim footnote: `"Hatched bars (FY 22-23) show a unit correction. FY-1 was filed as ₹1.2 L in \"lakhs\" and read as ₹115.0 L in \"crores\"; FY-17 ..."` — `FY-1` is NOT shown on chart or table when window is 15, and `1.15` rounds to `1.2`.
- `showAll` state in `Charts.tsx` persists when `story` changes (`showAll` not reset).
- `<HatchDefs />` rendered inside both `<BarChart>`s via `<Customized>` → duplicate SVG IDs `hatch-accent` and `hatch-loss` ×2 in DOM.

**Change spec (`Charts.tsx`):**
1. **Responsive X-axis ticks:**
   - Compute container width or use a simple tick formatter / interval strategy that never overlaps on mobile:
     - Format tick labels compactly on narrow screens: helper `formatAxisTick(fy: string, compact: boolean)` → compact mode returns e.g. `'16'`? Better keep unambiguous FY: `'16-17'` is 5 chars (~32px at 11px font). At 345px width, plot area is ~270px → max ~8 ticks comfortably, ~6 on 320px.
     - Measure chart wrapper width with `useRef` + `ResizeObserver` (or `window.innerWidth` breakpoint `window.innerWidth < 640` state hook `useIsNarrow()` listening to resize) — a small `useMediaQuery('(max-width: 640px)')` hook inside `Charts.tsx` (~12 lines, clean, testable) is simplest and SSR/browser safe.
     - Set `interval`: compute `maxTicks = isNarrow ? 5 : 10`; `interval = visible.length <= maxTicks ? 0 : Math.ceil(visible.length / maxTicks) - 1` (or `'preserveStartEnd'` combined with explicit tick list — **best precision:** compute explicit `ticks` array by slicing `visible` indices evenly so exactly `<= maxTicks` ticks show including first and last: e.g. `step = Math.ceil((visible.length - 1) / (maxTicks - 1))`, pick indices `0, step, 2*step, ...` plus always last index; pass `ticks={selectedTicks.map(r => r.fy)}` and `interval={0}` with `tickFormatter` — explicit `ticks` prop guarantees exact tick positions regardless of Recharts interval quirks!).
     - Pass `tick={{ fontSize: isNarrow ? 10 : 11 }}` on `<XAxis>` (both revenue and profit charts share this config — extract a shared `xAxisProps` object so the two charts can never drift apart).
2. **Footnotes & table window consistency:**
   - In `ChartFootnotes` (wherever it maps corrections / `story.years`), filter by `visible` (pass `visible` in) so footnotes ONLY describe filings currently displayed on the chart/table. If `!showAll && story.years.length > CHART_WINDOW`, add a footnote line: `` `Showing FY ${visible[0].fy} to FY ${visible[visible.length-1].fy} (${visible.length} of ${story.years.length} financial years). ${story.years.length - visible.length} earlier years are shown via "Show all ${story.years.length} years".` `` (and if any corrected FY is outside `visible` when collapsed, note `${hiddenCorrections.length} unit correction(s) apply to earlier years outside this window` — do NOT name invisible IDs as if hatched on chart).
   - Change `<caption>` of table from static `"The numbers in a table"` to `` `The numbers in a table — ${visible.length === story.years.length ? `all ${visible.length} financial years` : `latest ${visible.length} of ${story.years.length} financial years (${visible[0].fy} to ${visible[visible.length - 1].fy})`}` `` (keep `sr-only` or visible caption style as currently designed).
   - Fix `1.15` → `1.2` rounding in footnote formatting: use `formatLakh(val, 2)` (or strip trailing zeros after `toFixed(2)` so `1.15` stays `1.15` and `8.91` stays `8.91` — better helper `formatLakhExact(v: number)` formatting up to 2 decimals with trailing-zero trim: `Number(v.toFixed(2)).toString()` so `8.9` → `8.9`, `1.15` → `1.15`). Never show `₹1.2 L` for `1.15` lakh filed value.
   - Reset `showAll` when loaded data changes: in `Charts` component `useEffect(() => { setShowAll(false) }, [story])` (import `useEffect`), or lift key — `useEffect` on `story` reference is clean since `App.tsx` creates a new `story` object on each load/reset.
3. **`HatchDefs` unique IDs (`Q-L1`):**
   - Give `HatchDefs` prop `idPrefix: string` (e.g. `idPrefix="rev"` and `idPrefix="profit"`), render pattern IDs as `${idPrefix}-hatch-accent` and `${idPrefix}-hatch-loss`, and reference `fill={`url(#${idPrefix}-hatch-accent)`}` in the matching chart's `Bar` shape. Keeps `<defs>` inside each chart's own `<svg>` (zero cross-SVG reference risk in Safari/print) with **zero duplicate DOM IDs**.
4. **Tap targets on nav (`App.tsx`) and timeline badges (`Timeline.tsx`):**
   - Nav links (`App.tsx:65–76`): add `inline-flex min-h-[44px] items-center` (keep font size/padding so visual density stays nice; `inline-flex items-center` centers text in 44px hit box).
   - Nav `"Download JSON"` button (`App.tsx:80`): change `min-h-[36px]` → `min-h-[44px]`.
   - Timeline `sm:` badges: change `sm:min-h-[32px]` → `sm:min-h-[44px]` (or `sm:py-2.5` giving ≥40–44px — use `sm:min-h-[44px]` to honestly match README line 71's 44px claim; visually check desktop spacing doesn't bloat card header — if card header looks too tall with 44px chips, instead update README line 71 wording in P3.5 to `"44px primary touch targets; inline text badges larger than text"` — prefer keeping `sm:min-h-[40px]` and accurate README wording if 44px looks bulky on desktop. Either way nav links & primary buttons MUST be 44px and README must match measured reality).

**Acceptance checks:**
- Default sample at 360px and 320px: collect `getBoundingClientRect()` of all visible X-axis tick `<text>` elements in each chart → **0 overlapping pairs** (`a.right <= b.left + 0.5` for consecutive ticks). Same test on 20-year dataset at 360px → ≤ 6 ticks per chart, 0 overlaps.
- 20-year dataset with outlier in hidden earlier year: collapsed footnote does NOT list that earlier filing's ID as a hatched bar; table `<caption>` states `"latest 15 of 20 financial years"`. Click `"Show all 20 years"` → footnote lists both in-window corrections and all 20 years appear. Load a different dataset → `showAll` resets to false.
- DOM check: `document.querySelectorAll('[id="hatch-accent"]').length === 0` (ids now prefixed per chart) and all pattern IDs unique.

---

## P1.9 — Interim guard for obvious non-interior unit anomalies (`Q-H1` safety net)
**Fixes:** partial mitigation of `Q-H1` before Phase 3 full outlier rules (keeps Phase 1 scope tight and safe).
**Files:** `src/logic/issues.ts` (`correctUnitOutliers` around lines 159–180), `src/logic/story.ts` (YoY guard only if safe — prefer issues note so `expected_values.json` never shifts).

**Problem:** Today `1.5` lakh latest revenue after `150, 135` lakh yields `hasCorrection: false`, KPI `₹1.5 L`, summary `"revenue fell 98.9%"`, zero warning — because loop is `i=1..len-2` and downward-only.

**Minimal safe Phase 1 mitigation (does NOT alter sample corrections or auto-convert borderline values):**
- Keep existing auto-correction rule unchanged for interior downward candidates so sample `S1239` behavior and `expected_values.json` stay identical.
- Add a **non-mutating warning issue** (severity `high` or `medium` — use `medium` `"Check"` with `Unit suspected` clear wording, or `high`? A 98.9% collapse to ₹1.5 L is material: use `high` if ratio `>= 20` against nearest non-zero neighbour, else `medium`) for:
  - Endpoint years (`i === 0` or `i === accounts.length - 1`) where revenue drops to `< neighbour / OUTLIER_RATIO` (i.e. `neighbour / candidate >= 20`) OR jumps to `> neighbour * OUTLIER_RATIO` (upward slip like entering `crores` magnitude — actually upward slip from crores/lakh mix when filing says `lakhs` could be `candidate > neighbour * 20`).
  - Interior upward outliers (`candidate > neighbourMedian * OUTLIER_RATIO`) — warn without silently rewriting (or convert upward only if you choose; **Phase 1: warn-only for upward & endpoints**, Phase 3 can upgrade auto-correction if tests prove safe). Explicitly label `handling`: `"Suspected unit mismatch on ${id} (${revenueLakh} L vs neighbouring years) — NOT auto-corrected; check the PDF before relying on this year's change %."` Give id `suspected-unit-${candidate.uid}` and prefix in `view.ts` `issueBadge` (`if (issue.id.startsWith('suspected-unit-')) return 'Unit to verify'`) — make sure its `filingIds` marks the FY appropriately (note: `Timeline` `doubtfulFilingIds` / `view.ts` conflict sets — optional to add to doubt marking, not required for warning card).

**Acceptance tests:** Sample `filings.json` produces **zero** `suspected-unit-*` issues (sample has no other unit anomalies — verify with test!). `100, 120, 150, 135` L followed by `1.5` `"lakhs"` → produces a warning issue and `corrected` Map is NOT silently rewritten (so no fake auto-fix) while user sees clear warning. Interior 1.5 L between 150 L neighbours (symmetric) also warns rather than silently ignored.

---

## P1.10 — GitHub remote + Vercel live deploy + README live link (User + Agent together)

**User actions (agent cannot authorize these alone):**
1. Create a GitHub repository under `sunilt808` (private or public per your preference — brief asks for a shareable GitHub link or repo access; public is simplest for reviewers) via `gh repo create filesure --private --source=. --remote=origin` (or `--public`). Then push both `main` and `improvements`: `git push -u origin main improvements`.
2. Import repo in Vercel (https://vercel.com/new) OR run `npx vercel` then `npx vercel --prod` from repo root.
   - Confirm Vercel production branch is **`main`** (Vercel defaults production branch to `main` when importing a repo whose default branch is `main` — set default branch on GitHub to `main` via `gh repo edit --default-branch main`).
   - Framework preset: Vite; Build command `npm run build`; Output directory `dist` (already in `vercel.json`); Node version 20+.
3. Once you have the real production URL (e.g. `https://filesure-xxxx.vercel.app`), update `README.md` line with `- **Live link:** add your Vercel URL here after deploy` to `- **Live link:** https://<your-real-url>` (put real URL only — never a guessed one). Also replace screenshot placeholder once you capture a clean screenshot of the updated UI.
4. Merge Phase 1 into `main`, push `main`, confirm Vercel deployment for that commit is **Ready**, and open the live URL in Incognito.

---

## Phase 1 Verification Gate (must pass before merging to `main`)

Run in PowerShell (separate lines — no `&&`):
```powershell
git status -sb
npm test
npm run typecheck
npm run lint
npm run build
```

Browser verification (on dev server `http://localhost:5173/` and on live Vercel URL after deploy):
1. **Sample regression:** Default sample loads; KPIs/values match `src/data/expected_values.json`; summary 4th sentence reads `"9 things to check in the data: 3 high-priority items and 6 other notes."` (verify count numbers programmatically from `allIssues`); **no** `"0 data notes below."` when notes are 0; unit footnote only names `FY 23-24` (`S1239`).
2. **Download JSON:** Click `Download JSON` in real browser → file `filings.json` downloads; for default sample parsed content deep-equals `src/data/filings.json`; for uploaded custom JSON downloads byte-identical text.
3. **Error & upload flows (`P1.2`):** bad paste → valid file upload clears banner; same file picked twice works; `{}` gives helpful error keeping last good view; `{"filings":[]}` gives 1 Back button.
4. **Identity (`P1.1`):** `DUP` payload → 0 console errors, unique `[id^="issue-"]`, working badge anchors. `SAME` id across 3 FYs → correction only on 1 row/bar.
5. **Domain (`P1.3`, `P1.4`, `P1.6`):** `AOC-4` sample rows recognized as accounts; `ICICI Bank ` trailing space + separate-loan false-positive repro fixed; `BADF` unplaced; `not revised` not treated as revised.
6. **Mobile & long strings (`P1.7`, `P1.8`):** At 1280px, 360px, and 320px with Playwright/`agent-browser` or Chrome DevTools: **0 overlapping X-axis tick rects**, **`document.documentElement.scrollWidth <= clientWidth + 1`** (both default sample and 200-char-string stress payload), nav links ≥44px tall, no horizontal panning (`window.scrollX` stays 0).

**Git merge after Gate 1 passes:**
```powershell
git add src
git commit -m "fix: core data correctness, input handling, and mobile layout QA fixes"
git switch main
git merge --no-ff improvements -m "Merge phase 1 core fixes into main"
git push origin main improvements
git switch improvements
```
Verify production deploy on Vercel dashboard shows the new commit and check the live URL in Incognito before starting Phase 2.

---

## Parallel User-Only Track (do while AI agent writes Phase 1 code — ~45 min tonight)

These are brief blockers only you can do; doing them tonight prevents a last-minute rush tomorrow:

1. **Export real `.md` chat transcripts** from every AI tool you used for this project and save them in `D:\Shadowfox\filesure\ai-chats\...`:
   - **Gemini QA session** (currently `ai-chats/03-qa/` has only `01-qa-prompt.md` even though README credits Gemini for QA, bug fixes, UI polish & reviews).
   - **Claude planning chat** (currently `02-build/00-planning-prompt.md` only).
   - **Research chats** (ChatGPT Deep Research, Perplexity, DeepSeek if used in chat — `01-initial-research-prompt.md` and `02-research-and-execution-prompt.md` are prompt-only files).
   - **The session where `ai-chats/02-build/01-build-prompt.md` was sent** — verified NOT present in `02-opencode-build-session.md` (`"I need to build a company story dashboard for this task."` does not appear in that file). Export that real chat `.md` as e.g. `ai-chats/02-build/01-build-session.md` (keep prompt file too).
   - **OpenCode build sessions:** use OpenCode's export (`opencode export` or session export to `.md`) for any additional OpenCode sessions you ran beyond the one already saved.
2. **Fix share links so they open signed out in an Incognito window:**
   - **ChatGPT** `https://chatgpt.com/share/6b351b8e-9a3c-83e8-b011-de2a39729f2f` is broken: it loads the title `"Final report request"` but the body only shows `"Uploaded a file ... give me final report"`, `"Unable to load app preview"`, `"ChatGPT is temporarily experiencing issues"`, `"Chat stopped unexpectedly"` — no report text (it tried to preview a Deep Research connector artifact). **Fix:** in ChatGPT open the actual conversation message thread (not the Deep Research connector preview), use **Share → Create link**, open it in Incognito to confirm full text is visible, and replace the URL in `ai-chats/README.md` and `02-build/00-planning-prompt.md` (wherever referenced). If it cannot be shared cleanly, rely on the real `.md` export and replace share link with a working one.
   - **Perplexity** `https://www.perplexity.ai/session/67dab3c7-d86a-453f-8bd0-959330fd87e0` is an internal `/session/` URL. Click Perplexity's **Share** button on the thread to get the public share URL, test in Incognito, update README links.
   - **DeepSeek** (`https://chat.deepseek.com/share/cap2jha2nlgj3qbxzf`) and **Claude** (`https://claude.ai/share/a9d71f95-117f-4c37-8eb5-d2a56ade13b4`): open in Incognito and confirm full content loads (automated checks timed out / returned SPA shells on this machine, so human Incognito check is required).
3. Do NOT edit or rewrite old prompt `.md` text to look cleaner unless removing accidental secrets — brief requires unedited exports.
