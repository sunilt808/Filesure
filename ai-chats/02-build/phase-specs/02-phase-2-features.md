# Phase 2 — Domain Intelligence & Your UX Enhancements

**Branch:** `improvements` (continuing after Phase 1 merged into `main`).
**Time box:** ~2.5–3 hours (target morning / early afternoon of 31 Dec).
**Goal:** Ship 6 of your 8 planned upgrades (`U5`, `U4`, `U1`, `U2`, `U6`, `U7`) on top of Phase 1's clean data core. (`U3` Print/PDF and `U8` lazy charts are in Phase 3 with cross-feature guards.)

**Read first:** `tmp/improvements-plan.md` section 5 (Global Execution Guardrails). Never use `&&` in PowerShell. Do NOT touch `src/data/filings.json` or `src/data/expected_values.json`.

**Assumed completed in Phase 1 (verify before starting — if any missing, do that Phase 1 item first):**
- `NormalisedFiling.uid` (unique per input row), unique `Issue.id`s, `corrections` keyed by `uid`.
- `NormalisedFiling.kind: FormKind` via `classifyForm` supporting MCA codes (`AOC-4`, `MGT-7`/`MGT-7A`, `CHG-1`, `CHG-4`).
- Shared `src/logic/loans.ts` exporting `pairLoans(filings)` returning `{ registrations, pairs, unmatchedRepayments }`.
- `LoadData` file errors/reset fixed; `Summary` `isCustom` prop & consistent `highIssueCount`.
- `Charts.tsx`: responsive explicit X-axis `ticks`, `HatchDefs` with `idPrefix`, `ChartFootnotes` scoped to `visible`, `showAll` reset on `story` change, `<caption>` showing window range.

**Priority tiers inside Phase 2 (use to protect deadline):**
- **Must-have (highest CA/client value & your section headers):** `P2.1` (`U5` Loan status), `P2.2` (`U4` Capital & Ownership), `P2.3` (`U1` Severity chips), `P2.6` (`U7` Drag-drop + presets — fast to build, very demo-friendly).
- **High-value if on schedule:** `P2.4` (`U2` As-filed vs Corrected toggle), `P2.5` (`U6` Timeline category filter).
- Never leave a half-wired toggle or button in the build at freeze time (18:00 IST): an item is done only when tests pass AND its empty/mobile states are verified. If a non-must-have item isn't cleanly done by 15:00 IST, drop/revert it cleanly (`git checkout -- <files>` or remove commit before merge) rather than shipping it broken.

---

## P2.1 — Loan / Charge Status Summary (`U5` — your original #5)

**Target files:** `src/logic/story.ts` (or compute in `src/logic/loans.ts` and expose on `Story` — prefer logic in `loans.ts` and field on `Story`/`StorySummary` wired in `story.ts`), `src/logic/types.ts`, `src/components/Summary.tsx` (new strip directly below Capital strip or below summary text), `src/logic/logic.test.ts`.

**Feature spec (from your plan):**
Pair `Loan registered` (`CHG-1`) and `Loan repaid` (`CHG-4`) into statuses:
- `Repaid` — matched open registration with repayment dated on/after registration.
- `Open` — registration with no matched repayment in this file (also include repayment pending — loans that may predate the file only if clearly labeled).
- `Date conflict — verify` — pair flagged `conflict: true` by `pairLoans` (repayment date precedes matched registration date).
- Also surface `Repayment with no prior registration` (`unmatchedRepayments`) in a small note line (not as a fake `Open` loan).

**Implementation rules (prevent false precision):**
1. Call the **same** `pairLoans(story.filings)` from Phase 1 — never write a second pairing algorithm in `story.ts` or `Summary.tsx`. Because `issues.ts` loan-conflict cards also call `pairLoans`, the status strip and the red/yellow conflict cards can never disagree.
2. Build summary model in `src/logic/loans.ts`: `summarizeLoans(filings): LoanStatusSummary` returning:
   - `items: Array<{ key: string; lenderLabel: string; amountLabel: string; regDate: string; regId: string; payDate: string | null; payId: string | null; status: 'Repaid' | 'Open' | 'Date conflict — verify' }>`
   - `counts: { open: number; repaid: number; conflict: number }`
   - `unmatchedCount: number`
   Use `formatInrCompact` from `loans.ts` (or `formatInr` + crore/lakh helper) so ₹1 lakh never prints `₹0.0 crore`.
3. `Lender` display label: use the registration's original `lender` string trimmed (fallback `'Lender not stated'`).
4. **UI (`Summary.tsx`):** render a clean card section titled **"Loans & charges"** with a 3-tile count header (`Open`, `Repaid`, `Date conflict — verify`) and a compact list/table of loan rows (Lender · Amount · Status badge · Dates / filing IDs). Reuse badge colors:
   - `Open` → neutral/amber (`Check`-like tone)
   - `Repaid` → green (`text-success` / existing palette classes used for positive values)
   - `Date conflict — verify` → red (`danger` / existing high-priority classes)
   - Only render this section when `items.length > 0 || unmatchedCount > 0` — **never show an empty `0 Open / 0 Repaid` box on a company with no loans** (default sample: check whether sample has loans — yes, sample has `loan-conflict` and loan events, so it will render for sample).
5. Add footnote line under the list: `"Matched by lender name and exact amount in filing order. Verify against MCA charge register (CHG-1 / CHG-4)."` — sets honest expectations for CA reviewers.
6. All rows must wrap at 360px (`min-w-0`, `[overflow-wrap:anywhere]`, badges `flex-wrap`).

**Tests:** sample loan summary matches `pairLoans` counts; 2 separate loans same lender different dates both classified correctly (`Repaid` and `Open` as appropriate, never merged into 1); conflict pair appears in both `Date conflict — verify` count and `Issues` conflict card count.

---

## P2.2 — Capital & Ownership Strip (`U4` — your original #4)

**Target files:** `src/logic/story.ts`, `src/logic/types.ts`, `src/components/Summary.tsx`, `src/logic/logic.test.ts`.

**Feature spec (from your plan):**
Surface three business-owner numbers that are already buried inside events:
1. **Incorporation capital** (from `Incorporation` `capital_inr` and date).
2. **Share allotment raises** with implied ₹/share (from `Share allotment` `raised_inr`, `shares` — `view.ts:42` already computes `Math.round(raise / shares)`; move that per-share computation into a pure helper in `story.ts` or `view.ts` so both `describeEvent` and `Summary` use the same function — **don't duplicate formula**).
3. **Annual return shareholder progression** (`2 → 2 → 5` on default sample).

**Implementation rules:**
1. Add `capitalOwnership` to `Story` (in `story.ts` computed from `filings` filtered by `f.kind`):
   - `incorporation: { date: string; capitalInr: number | null } | null` (pick earliest `incorporation` filing by `filed`; if multiple, pick earliest and let timeline show rest).
   - `allotments: Array<{ id: string; date: string; fy: string | null; shares: number | null; raisedInr: number | null; perShareInr: number | null }>` sorted by `filed` — `perShareInr = shares > 0 && raisedInr !== null ? raisedInr / shares : null`.
   - `totalRaisedInr: number | null` (sum of `raisedInr` where non-null; `null` if none have amounts).
   - `shareholderTrail: Array<{ fy: string; count: number; id: string }>` from `annual-return` filings where `typeof fields.shareholders === 'number'` sorted by `filed` (or by `financialYear` chronologically — sort by parsed `filed` date to be consistent with timeline, display FY + count).
   - Only render the Capital & Ownership strip when at least one of these three has data (`incorporation !== null || allotments.length > 0 || shareholderTrail.length > 0`).
2. **UI (`Summary.tsx`):** place right below the 4 KPI cards (before or after summary text — below KPI cards keeps summary numbers together; choose directly below KPI grid so it reads as "Business snapshot" extension). Use a clean bordered section `"Capital & ownership"` with 3 compact sub-blocks in a responsive grid (`grid-cols-1 sm:grid-cols-3 gap-4`):
   - **Incorporation capital:** `formatInr(capitalInr)` (+ crore/lakh equivalent via `formatInrCompact` from `loans.ts` — export `formatInrCompact` from a shared formatter or `format.ts` so `loans.ts` and `Summary` both import it without circular deps; best home: `src/logic/format.ts`!) + date (`formatShortDate(date)`).
   - **Share allotment raises:** total raised (if >0 allotment with amounts) and per-allotment compact list, e.g. `50,000 shares for ₹5,00,000 (₹10 each) · 12 Oct 2021`. Show up to 3 and `" + N more (see timeline)"` if more than 3 so long histories don't bloat summary.
   - **Shareholder progression:** render `2 → 2 → 5` in large semibold numerals with FY labels underneath (`FY 20-21 · FY 21-22 · FY 22-23`) — keep wrapping safe on 360px (`flex flex-wrap gap-x-2 gap-y-1`, or horizontally scrollable inner row `overflow-x-auto` confined to the box if >6 years so page never overflows).
   - If one sub-block has no data, show a muted one-line `"Not stated in this file."` inside that sub-block (don't fake `₹0`).
3. Reuse `formatInr` (`src/logic/format.ts`) for INR amounts so Indian digit grouping (`₹1,00,000` not `₹100,000`) is preserved.

**Tests:**
- Sample fixture produces expected shareholder sequence from `filings.json` annual returns, incorporation capital, and allotment `perShareInr` math (`raisedInr / shares` unrounded or rounded consistently with `describeEvent` — round to whole rupees `Math.round` to match `view.ts:42`).
- Allotment with `shares: 0` or missing `raised_inr` gives `perShareInr: null` and renders `"per-share price not stated"` instead of `Infinity` / `NaN`.
- Company with no incorporation/allotment/shareholder fields does NOT render the strip.

---

## P2.3 — Severity Filter Chips on `"What's wrong in the data"` (`U1` — your original #1)

**Target files:** `src/components/Issues.tsx` (check parent `src/App.tsx` to see whether `Issues` also renders unplaced/invalid records separately — keep filter scope honest). Also consider `src/logic/logic.test.ts` or a pure filter helper in `src/logic/view.ts` for unit testing.

**Feature spec (from your plan):**
Filter pills at the top of the Data audit section: `All` (`all`), `High priority` (`high`), `Check` (`medium`), `Note` (`low`).

**Important consistency rules (ties directly to Phase 1 `Q-H2` fixes and `U3` Print in Phase 3):**
1. **Labels must match badges on cards.** Existing `severityText` in `Issues.tsx:11` maps `medium` → `'Check'` (your plan's chip labels `All` / `High priority` / `Check` / `Note` match `High priority` / `Check` / `Note` badges!). Verify badge component text in `Issues.tsx` and use the **exact same labels** on chips so a user clicking `"Check"` sees only cards badged `"Check"`.
2. **Decide explicitly how the `"Unplaced records"` card is filtered:**
   - In Phase 1 we aligned unplaced records with `High priority` (`highIssueCount = highIssues.length + invalidRecords.length`, red `"High priority"` badge on unplaced card).
   - Therefore: **`All` and `High priority` chips include the `"Unplaced records"` card** (when `invalidRecords.length > 0`); `Check` and `Note` chips hide the unplaced card. State this in a tiny line or keep intuitive — user clicking `"High priority"` expects to see the most serious data issues, and unplaced records ARE serious. Do NOT hide unplaced records under `Check` or `Note`.
3. **Show counts on each chip** so filtering is informative at a glance, e.g. `All (9)` · `High priority (3)` · `Check (2)` · `Note (4)` — compute counts from the full unfiltered `issues` (+ `invalidRecords` counted in `All` and `High priority`? Be careful: if `All` chip count says `9` but list shows 9 issue cards + 1 unplaced card = 10 cards, that's confusing). Keep it simple and exact:
   - `All` count = `issues.length + (invalidRecords.length > 0 ? 1 : 0)` (number of cards actually shown).
   - `High priority` count = `issues.filter(i => i.severity === 'high').length + (invalidRecords.length > 0 ? 1 : 0)`.
   - `Check` count = `issues.filter(i => i.severity === 'medium').length`.
   - `Note` count = `issues.filter(i => i.severity === 'low').length`.
   - Sum of High + Check + Note equals All (since invalidRecords contribute exactly 1 card to All & High).
4. **Filter state & empty-filter state:**
   - `const [filter, setFilter] = useState<'all' | Issue['severity']>('all')`.
   - Reset `filter` to `'all'` when `story` changes (`useEffect(() => setFilter('all'), [story])` — pass `story` or a `storyKey` prop, or reset key on `<Issues>` in `App.tsx`: `key` derived from load counter. Simplest: pass `resetKey` or `story` reference effect).
   - If a chosen filter has 0 matching cards (possible when counts update, or 0 low notes): render a friendly box inside the list area `"No items in this category. Show all issues."` with a button resetting to `'all'` — never render a blank section.
   - Also handle `issues.length === 0 && invalidRecords.length === 0` overall: keep existing `"No issues found"` empty state and hide the chips entirely (chips above "nothing wrong" are noise).
5. **Accessibility & touch targets:**
   - Wrap buttons in `<div role="group" aria-label="Filter data issues by priority" className="flex flex-wrap gap-2">`.
   - Each button: `min-h-[44px] rounded-full border px-4 text-sm font-medium transition` with active vs inactive contrast-safe classes (e.g. active `bg-accent text-white border-accent`, inactive `bg-white text-ink border-line hover:bg-paper`).
   - Add `aria-pressed={filter === value}` to each chip button.
   - Keep card `id={`issue-${issue.id}`}` and anchors working after filtering (badge links from timeline only link to issues present under `All`; when a filter hides a card, its anchor target isn't mounted — **important gotcha:** Timeline `"Check"` badge links to `#issue-${issue.id}`. If user filters Issues to `Note` and then clicks a Timeline `"Check"` badge higher on the page, the target is unmounted so browser scroll does nothing!).
     - **Fix cleanly (small addition to `App.tsx` or `Issues.tsx`):** lift `issueFilter` state up to `App.tsx` (or add a click handler on timeline badge anchors via `onBadgeClick` / custom event) — simplest clean React pattern: lift `issueFilter` state into `App.tsx` and pass `issueFilter` + `onIssueFilterChange` to `<Issues>`, and pass an `onNavigateToIssue(issue)` callback or handle hash-click in `App.tsx` so clicking any `#issue-...` anchor in Timeline resets `issueFilter` to `'all'` if that issue is currently filtered out (or sets filter to that issue's severity). Implement cleanly with a small helper `revealIssue(issueId)` in `App.tsx` that sets `issueFilter` to `'all'` before letting browser jump (or `setIssueFilter('all')` then `requestAnimationFrame(() => document.getElementById(...)?scrollIntoView())`). Test this specific cross-component flow!
6. **Print compatibility for Phase 3 (`U3`):** implement filtering via conditional render OR CSS-hidden with a class `filter-hidden` that `@media print` overrides to `display: block !important` — **recommend conditional render + Phase 3 `beforeprint` reset OR render filtered-out `<li>`s with class `hidden print:block` (Tailwind `print:` variant — check `tailwind.config` if `print` variant enabled; Tailwind v3+ supports `print:` out of the box).**
   - Cleanest approach using Tailwind: render ALL cards, apply `className={matchesFilter ? '' : 'hidden print:block'}` on each `<li>` (and for unplaced card `hidden print:block` when filter excludes it), and hide the chip bar in print with `print:hidden` (or explicit `.print-only` styles). That way **printing a client brief always includes the full audit regardless of on-screen filter**, and anchor `getElementById` can always find elements (just reveal on anchor click). Confirm `print:block` works in build by inspecting generated CSS or testing print preview in Phase 3.

**Tests / checks:** pure filter helper tested in Node (`filterIssues(issues, 'high')` etc.); browser check chip clicks update visible cards, `aria-pressed`, counts, anchor navigation from Timeline reveals target card, empty-filter message appears when applicable.

---

## P2.4 — `"As-filed vs. Corrected"` Toggle on Charts (`U2` — your original #2)

**Target files:** `src/components/Charts.tsx` (and `view.ts` if extracting pure series mapper for tests).

**Feature spec (from your plan):**
Let user view `S1239` as filed (`₹8.91 L`) vs corrected (`₹891.0 L`) on charts.

**Design decision (avoid unit chaos on one axis):**
All bars on the chart axis are in **lakh** (converted from each filing's declared unit, **without** the unit-outlier correction when `"As filed"` is selected). For `S1239` declared as `8.91` in `"crores"`:
- In **Corrected** mode: bar height is `row.revenueLakh` (`891` lakh = ₹8.91 crore), hatched pattern (as today) shows it was unit-corrected from `8.91` lakh.
- In **As filed** mode: bar height is `row.correction.filedRevenueLakh` (`8.91` lakh — the number that would appear if you trusted declared `unit: "lakhs"` or raw figure? **Be precise about what `filedRevenueLakh` means in `UnitCorrection`:** read `issues.ts:180–205` to confirm how `filedRevenueLakh` is computed!).

**CRITICAL — verify exact meaning of `filedRevenueLakh` before coding:**
Your plan text says `"S1239 as filed (₹8.91 L) vs corrected (₹891.0 L)"`. In sample `filings.json` `S1239` is filed with `revenue: 8.91`, `unit: "crores"`? Or `unit: "lakhs"`? **Check `src/data/filings.json` for `S1239` and `issues.ts` `UnitCorrection` fields first:**
- If `S1239` has `revenue: 8.91, unit: "lakhs"` and true value is `8.91` lakh written when neighbours are `~891` lakh? Or `revenue: 8.91, unit: "crores"` mislabeled `"lakhs"`? Read the actual `UnitCorrection` construction in `issues.ts:195–207` and use the fields it already computes:
  - It stores `filedRevenueLakh` and `filedProfitLakh` (value as declared/converted under original unit) vs corrected values (`row.revenueLakh` after applying `revenueFactor` / corrected unit). Check existing tooltip in `Charts.tsx` — it already formats both filed-as number and corrected number in tooltip! **Reuse the exact numbers already shown in the corrected-bar tooltip** for the `"As filed"` bar heights (`correction.filedRevenueLakh` and `correction.filedProfitLakh`) so toggle and tooltip never disagree. State the exact mapping in code comments once you confirm from `issues.ts`.

**Implementation spec:**
1. State `const [mode, setMode] = useState<'corrected' | 'asFiled'>('corrected')`. Reset to `'corrected'` when `story` changes (`useEffect` on `story`, alongside `setShowAll(false)` from Phase 1).
2. Build chart series data from `visible` mapping `row`:
   - `revenue` = `mode === 'corrected' ? row.revenueLakh : (row.correction ? row.correction.filedRevenueLakh : row.revenueLakh)`
   - `profit` = `mode === 'corrected' ? row.profitLakh : (row.correction ? row.correction.filedProfitLakh : row.profitLakh)`
   - In `asFiled` mode disable hatch fill on corrected bars (`fill` solid normal color) — hatching means "unit correction applied" and in As-filed mode no correction is applied visually; add legend/subtitle text `"Unverified figures — converted from declared units without unit corrections"` so user immediately understands why bars dropped.
   - Tooltip in `asFiled` mode: show `"As filed: ₹8.91 L (declared unit: ...)"` plus `"Corrected value: ₹891 L (see Corrected view)"` on rows that have a correction so user gets context at a glance without misleading comparison.
3. Toggle UI above both charts (next to `"Show all years"` button, keep controls tidy on 360px — `flex flex-wrap items-center justify-between gap-3`):
   - Two buttons in a segmented control (`role="group" aria-label="Chart figures mode"`): `"Corrected"` and `"As filed"`, `min-h-[44px]`, `aria-pressed`, active style `bg-accent text-white`.
   - Hide or disable the toggle cleanly if `story` has **zero** `correction` entries (`const hasCorrections = story.years.some(y => y.correction)`): if no unit corrections exist on the dataset, don't show a toggle that switches between two identical charts (render nothing extra — cleaner on custom clean inputs).
4. Chart section subtitle / footnote updates with `mode`:
   - `asFiled` mode footnote: `"As-filed view: bars show figures converted from the unit written in each filing, before unit corrections. Compare hatched years in Corrected view before using growth percentages."`
   - Also label that summary KPIs, table YoY % and data audit remain based on corrected series (table keeps `As filed` column already present if it has one — check `Charts.tsx` table columns: if table has `"As filed"` column already, mention `"Table keeps both As filed and Corrected columns"`). Keep it clear that the toggle is on the **charts**.
5. Ensure X-axis tick logic from Phase 1 (`ticks` explicit array) is unaffected by `mode` (`ticks` uses `visible` `fy` values).

**Tests / checks:** pure mapper test (`chartSeriesData(visible, 'asFiled')` returns `filedRevenueLakh` for corrected rows, `row.revenueLakh` for others; `'corrected'` returns `row.revenueLakh`). Browser check: clicking As filed visibly drops `S1239` bar, aria-pressed updates, toggling Show all years keeps mode, loading new dataset resets to Corrected, zero new console errors.

---

## P2.5 — Timeline Category Filter (`U6` — your original #6)

**Target files:** `src/components/Timeline.tsx` (and filter state in `Timeline` or lifted if needed — no cross-section anchors depend on Timeline filtering except `#timeline` section itself, so local state in `Timeline.tsx` is fine).

**Feature spec (from your plan):**
Pills: `All` · `Accounts only` · `Loans & Governance`.

**Category mapping (use `event.kind` / `row.accounts` from Phase 1 `classifyForm` — never string-match `form` again here):**
- `all`: show every `story.years` row unchanged.
- `accounts` (`Accounts only`): show years that have at least one accounts filing (`row.events.some(e => e.kind === 'accounts')` — note `row.accounts !== null` is true when accounts exist, but deduped/revised losers may still appear in `row.events` while `row.accounts` is the chosen winner; use `row.accounts !== null || row.events.some(e => e.kind === 'accounts')` and display count of matching years). Leave the content of each shown year card intact so user still sees full context of that financial year.
- `governance` (`Loans & Governance`): show years that have **non-accounts corporate/filing events** — i.e. `row.events.some(e => e.kind !== 'accounts')` (includes `loan-registered`, `loan-repaid`, `annual-return`, `incorporation`, `share-allotment`, `director-joined`, `director-left`, and `other` MCA form filings). Leave content of shown cards intact.

**Why filter whole year cards rather than inner bullet lines:** cards are year-scoped story cards with FY heading, revenue/profit summary, badges and gap box. Filtering inner bullets only would leave `"No accounts filed for FY ..."` boxes or nearly-empty FY cards that feel broken. Filtering year cards keeps every visible card coherent and meaningful.

**Implementation details:**
1. `const [filter, setFilter] = useState<'all' | 'accounts' | 'governance'>('all')`; reset to `'all'` on `story` change (`useEffect` on `story`).
2. Compute filtered list `visibleYears` with `useMemo`. Keep `key={row.fy}` (or existing key) on `<li>` cards.
3. Show count line next to controls: `` `Showing ${visibleYears.length} of ${story.years.length} financial years` ``.
4. Empty-filter state (e.g. dataset has accounts only, user clicks `Loans & Governance`): render box `"No ${label} events in this file. Show all years."` with button to reset to `'all'` (check BEFORE mapping so user is never staring at a blank timeline section with no explanation). Also disable or show `(0)` count on category pills so user knows count upfront — `Loans & Governance (0)` with count badge is clear and avoids confusion.
5. Buttons: `role="group" aria-label="Filter timeline by filing type"`, `min-h-[44px]`, `aria-pressed`, `flex-wrap`, same pill visual language as `U1` severity chips (consistency across page).

**Tests / checks:** pure filter helper unit-tested on sample (`accounts` shows 8 account years; `governance` shows years with loans/allotments/directors/annual returns/incorporation; union is sensible). Browser check at 360px and 1280px, anchor `#timeline` scroll still works, filtering then `"Back to the sample"` resets cleanly.

---

## P2.6 — Drag-and-drop JSON + Sample Presets (`U7` — your original #7)

**Target files:** `src/components/LoadData.tsx`, `src/App.tsx` (empty-state preset button if desired — optional), **create `src/data/messy-sample.json`**, optionally `src/logic/story.ts` (only if needed to load custom preset via existing `handleLoad` — existing `App.tsx` `handleLoad(text)` already handles any JSON text and sets `isCustom`, so presets can just call `onLoad(text)`!).

**Important detail on `"Load sample"` / sample presets:**
`App.tsx` already has `handleReset` (resets to `sampleRaw` and clears `isCustom` so default note shows properly). For presets in `LoadData`, add props `onResetToSample: () => void` (wire `handleReset` from `App.tsx`) so clicking `"Default sample"` restores the true built-in sample state rather than treating `sampleRaw` text as a custom upload (which Phase 1 `isCustom` prop distinguishes for the summary subtitle!).

**Feature spec:**

### A. Drag-and-drop zone on upload card (`LoadData.tsx`)
- On the file upload box (`<label>` wrapping `<input type="file">` — read `LoadData.tsx` lines 30–62 to preserve keyboard-accessible native file input inside label):
  - Add `onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setIsDragging(true) }}`
  - `onDragEnter` same (`preventDefault` required so browser doesn't open JSON in tab!)
  - `onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsDragging(false) }}` (prevents flicker when moving over child spans inside dropzone)
  - `onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); const file = e.dataTransfer.files?.[0]; if (file) void handleFile(file) }}`
  - Also add document-level `window` `dragover`/`drop` prevention while component mounted via `useEffect` ONLY if needed to stop accidental browser navigation on drop outside box — nice safety touch (`window.addEventListener('dragover', prevent); window.addEventListener('drop', prevent)` with cleanup, preventDefault on window dragover/drop is harmless when dropzone handles its own `stopPropagation`).
- `handleFile(file: File)` refactor: currently `handleFile` likely reads `e.target.files?.[0]` from change event — change signature to `handleFile(file: File)` and call it from both `<input onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f) }}>` and dropzone `onDrop`.
  - Inside `handleFile`: `setFileError(null); clearError()` first (Phase 1 pattern), check `file.size > MAX_INPUT_BYTES` → `setFileError('That file is too large. Please use a JSON file under 1 MB.')` and return, check extension/MIME leniently (accept `.json` or `application/json` or even text if user renames — don't reject valid JSON pasted from a file named `.txt` harshly; optional gentle warning only, rely on JSON.parse).
  - Wrap `await file.text()` in `try { onLoad(text) } catch { setFileError('Could not read that file. Please try again.') }` with `finally { if (inputRef.current) inputRef.current.value = '' }` (already Phase 1).
- Visual drag feedback: `isDragging ? 'border-accent bg-accent-soft ring-2 ring-accent/30' : 'border-line bg-paper'` (use existing theme color classes — check `tailwind.config` for exact token names like `accent-soft` or `bg-paper` before using, fallback `bg-paper` / `border-accent`). Add helper text: `"Drag & drop a .json file here, or click to browse"`.

### B. 1-click sample presets (`LoadData.tsx`)
Create `src/data/messy-sample.json` — a small, realistic second company dataset (~14–18 filings across 5 FYs `2020-21` to `2024-25`) designed to demo the dashboard's strengths to FileSure in 1 click:
- `company`: `"Sunrise Agro Components Pvt Ltd"` (explicitly fictional, with `"note": "Demo sample with deliberately messy filings for testing error handling and data corrections."` so `Summary` `note` displays this honest label instead of generic fallback!).
- Include deliberately diverse cases that exercise **Phase 1 fixed logic**:
  1. One interior unit mismatch that the outlier rule **corrects** (so `Corrected` hatching + `As-filed vs Corrected` toggle `U2` work on preset too — make sure numbers clearly violate neighbour band by `OUTLIER_RATIO` the way sample `S1239` does; copy the *ratio pattern* from `S1239` in `src/data/filings.json`, e.g. raw value in crores vs unit lakh confusion matching `convertToLakh` and `issues.ts` thresholds — **verify with a quick node script that running `buildStoryFromText` on your new JSON produces at least 1 `correction` and hatched bar**).
  2. Two share allotments with `raised_inr` and `shares`, one incorporation with `capital_inr`, 3 annual returns with increasing `shareholders` (`3 → 4 → 6`) → exercises `U4` Capital & Ownership strip cleanly.
  3. Two loans from same lender (`"Kotak Bank"` vs `"Kotak Bank "` trailing space!) — one clean register→repay and one genuine date conflict or clean pair → exercises `U5` Loan status and `pairLoans`.
  4. One gap year missing accounts (`status: "missing"` or simply no accounts for that FY), one duplicate filing (`same id` appearing twice identically → dedupe note, not crash), mixed date formats (`"12/08/2021"` DD/MM/YYYY alongside ISO), out-of-order records in array, one `AOC-4` form code row → exercises MCA `formKind` support.
  5. One invalid unplaced record (`id: "BAD-1"`, `filed: "32/13/2022"`) → shows Unplaced records card cleanly without breaking page.
- Preset buttons UI in `LoadData` below (or above) paste area:
  - Label small muted text: `"Try sample datasets:"`
  - Two buttons `min-h-[44px]`:
    - `"Clean sample"` → `onResetToSample()` (also `setPaste(''); setFileError(null); clearError()` so paste box doesn't keep stale text after preset load — good UX polish!).
    - `"Messy sample (unit + loan + gaps)"` → `onLoad(messyRawText)` where `import messyRawText from '../data/messy-sample.json?raw'` (Vite `?raw` import — `App.tsx` already imports `filings.json?raw` or similar; check `App.tsx` import of `sampleRaw` and use the exact same `?raw` pattern for byte-accurate Download JSON!). Also `setFileError(null); clearError(); setPaste('')` on click.
- Optional (2 lines, nice touch): in `App.tsx` empty-state (`{"filings":[]}` screen), add `"Load messy sample"` button next to `"Back to the sample"` so empty files have a 1-click path to a rich demo — only if trivial to wire, otherwise skip.

**Tests / checks:**
- Node test loading `src/data/messy-sample.json` through `buildStoryFromText` asserting: `hasFilings === true`, `summary.company === 'Sunrise Agro Components Pvt Ltd'`, summary note is the dataset's own `note` (not `"Made-up company"`), at least 1 `correction` exists, loan summary renders, `issues.length > 0`, `invalidRecords.length >= 1`, zero runtime exceptions and all `issue.id`s unique.
- Browser: drop a valid `.json` file onto card → loads & clears prior error; drop a >1 MB file → clear too-large banner and keeps previous view; drop invalid JSON → error shown, dropzone highlight clears; click `"Clean sample"` → back to default sample exact state (`isCustom` false); click `"Messy sample"` → loads messy company and `Download JSON` downloads that JSON; keyboard focus can still reach file input and preset buttons.

---

## Phase 2 Verification Gate (must pass before merging to `main`)

Run in PowerShell (no `&&`):
```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

Browser checks at **1280px and 360px** (and 320px for overflow):
1. **Sample page:** Capital & ownership strip shows correct incorporation capital, raises (₹/share matches timeline), and shareholder trail; Loans & charges strip statuses match Data audit loan cards (no contradiction).
2. **Severity chips (`U1`):** Click each of `All` / `High priority` / `Check` / `Note` → counts on pills match visible cards, unplaced card behaves per spec, `aria-pressed` updates, click Timeline `"Check"` badge while a filter is active → issue is revealed and scrolled to.
3. **As-filed toggle (`U2`):** Click `As filed` → `S1239` bar drops to as-filed value, tooltip explains both values, footnote explains unverified mode; `Corrected` restores hatched bars; hidden entirely on a dataset with 0 corrections.
4. **Timeline filter (`U6`):** All three filters update year cards, counts match, empty category shows friendly message, resetting restores all years.
5. **Drag-drop & presets (`U7`):** Test via DataTransfer drop simulation in Playwright (`page.dispatchEvent` with DataTransfer file) or real file drag; test both presets, `Download JSON` on messy preset.
6. **Overflow & a11y:** `document.documentElement.scrollWidth <= clientWidth + 1` at 360px and 320px on both sample and messy sample; all new buttons/chips have bounding-box height `>= 44px`; keyboard Tab order reaches every new control and focus ring is visible.

**Merge to `main` and verify Vercel deploy:**
```powershell
git add src
git commit -m "feat: loan and capital summaries, severity and timeline filters, chart modes, and upload presets"
git switch main
git merge --no-ff improvements -m "Merge phase 2 domain and UX enhancements into main"
git push origin main improvements
git switch improvements
```
Open live Vercel URL in a fresh browser window and verify new features work in production (check `As filed` hatching and JSON downloads — production bundle behavior matters here).
