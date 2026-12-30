# Phase 3 — Scale Hardening, Print/PDF, Lazy Charts, Evidence, Video & Submission

**Branch:** `improvements` (code merged to `main` once gates pass; only the user submits the application).
**Time box:** ~3–3.5 hours total — **strictly respect the hard feature freeze at 18:00 IST on 31 Dec 2026.**
**Deadline:** `https://careers.filesure.in/project/send` by **Thursday, 31 December 2026, 11:59 PM IST**. Aim to click submit by **9:00 PM IST**.

**Read first:** `tmp/improvements-plan.md` section 5 (Global Execution Guardrails). Never use `&&` in PowerShell. Never fabricate `.md` AI chat exports.

**Priority tiers:**
- **Must complete regardless (only user can do most of this):** `P3.6` (`ai-chats` `.md` files & working share links), `P3.7` (live production verification), `P3.8` (5–10 min video with camera on), `P3.9` (README links & final submission).
- **High value & low risk (do early in Phase 3 coding):** `P3.1` (large-input & missing-year scale bounds), `P3.5` (polish/a11y/copy batch), `P3.3` (`U3` Print/PDF), `P3.4` (`U8` Lazy-load Charts — implement together with `P3.3` guard).
- **Optional — do only if well ahead of schedule:** `P3.2` (`Q-H1` auto-correction v2 for endpoints/upward slips — Phase 1 `P1.9` already warns on these so wrong silent collapses are already flagged).

---

## P3.1 — Large-input performance, DOM bounds & missing-year grouping (`Q-M5`, `Q-L5`)

**Files:** `src/components/Issues.tsx`, `src/components/RawList.tsx`, `src/logic/issues.ts` (`detectMissingYears`, `detectValidationIssues` grouping), `src/logic/story.ts` (`fyRange` / `nextFy`), `src/logic/view.ts` (grouping helpers), `src/logic/logic.test.ts`.

**Measured baseline (must improve):**
With 5,000 records (`366,428` B — under 1 MB limit), ~half invalid:
- Render time **2,459 ms**, **32,807** DOM elements, **5,012** `<li>` elements.
- **2,510 `<li>` elements mounted inside closed `<details>`** (`RawList.tsx:26` wraps the entire raw list including **all 2,500 unpaginated `invalidRecords`** inside `<details>` — `<details>` hides visually via CSS but still mounts all DOM!).
- Unplaced IDs paragraph (`Issues.tsx:36` `.map(r => r.id).join(', ')`) was **24,516 characters** long; page height **492,660 px**; tiny post-render DOM read took **~310–327 ms**.

Separately (`Q-L5`): FY span `1800-01` to `2024-25` produced **201** `years` rows ending in bogus `'1999-00'`, `'2024-25'` (24 FYs missing from `years`), `summary.missingYears` = 199, and **223 separate `missing-accounts-*` high-priority cards** burying real issues.

### Fix A — `RawList.tsx` lazy mount inside `<details>` + pagination
1. Track open state on `<details>`: `const [open, setOpen] = useState(false)` and `<details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>`. Render inner list/table **only when `open === true`** (`{open && (...)}`). Closed `<details>` must mount **0 inner `<li>`/`<tr>` elements**.
2. When opened, paginate records (page size 50, `Previous` / `Next` buttons `min-h-[44px]` with `disabled` states, text `"Showing 1–50 of 5,000 records"`). Reset page to 0 on `story` change. Keep `<summary>` text accurate and readable.

### Fix B — `Issues.tsx` bounds & pagination
1. Paginate main audit `<ol>` list at **20 cards per page** with `Previous` / `Next` (`min-h-[44px]`) and `"Showing 1–20 of 250 issues"` when total > page size. Reset page to 0 when `filter` (`U1`) or `story` changes.
   - **Anchor compatibility:** Timeline `"Check"` badge links (`#issue-...`) must still jump to issues on later pages! Extend Phase 2's reveal helper in `App.tsx`: on badge navigation set `issueFilter` to `'all'` and set `issuePage` to `Math.floor(indexInFilteredList / 20)` before `scrollIntoView()`. Test a link to an issue on page 2+.
2. Unplaced records card (`Issues.tsx:36`):
   - Show at most first **30** IDs in summary `<p>` followed by `"... and N more (full list under Raw data below)."` (N computed, never negative).
   - Paginate inner per-record list at **25 per page** (never mount hundreds of `<li>`s at once).
   - **Cap `filingIds` chips on every issue card:** `Issues.tsx` renders chips from `issue.filingIds` — slice to first **15** and render a non-interactive `"+ N more"` chip so grouped issues never emit thousands of spans.

### Fix C — Group repetitive validation issues (`issues.ts` `detectValidationIssues` ~291–306)
If 1,000 records have `unit: "pounds"`, don't create 1,000 separate issue cards.
- Group by stable signature (sorted validation `reasons` joined, or reason template) into **one `Issue` per signature group**:
  - `id: \`validation-${slugOrHash}-group\`` (guaranteed unique — verify `id`s unique via Set in tests).
  - `severity`: keep existing severity rule (currently `medium` for remaining in-filing validation issues).
  - `filingIds`: full array of affected human IDs (used for count), **message** states `"${count} filings have ${reasonSummary}: ${firstFewIds}..."` (first 5 IDs max inline in text), `handling` truthful and specific (`"These filings stay in the timeline/table with readable values; invalid numeric fields are left blank (never treated as zero). Full record list is under Raw data below."` — make sure text matches actual behavior for date/id/fy vs numeric issues: Phase 1 `P1.4` already moved unreadable `filed` to `invalidRecords`).
- Update any existing unit test that assumed per-record validation count to assert group count + `filingIds.length` total.

### Fix D — Missing FY range grouping + consistent integer FY math (`Q-L5`)
1. Use pure integer FY start math everywhere in `story.ts` and `issues.ts`:
   - `startOf(fy) = Number(fy.slice(0, 4))`, `formatStart(s) = `${s}-${String((s + 1) % 100).padStart(2, '0')}``.
   - Build `fyList` = all FYs actually present in filings/events **plus** missing interior gap FYs only when the gap between consecutive present FYs is `<= 10` years. For a gap `> 10` years (e.g. stray filing year `1800-01` next to `2024-25`), do NOT generate hundreds of phantom `YearRow`s — emit **one** `missing-accounts` range issue describing the gap range and keep `story.years` to actual present FYs (plus bounded small gaps). No more `'1999-00'` rows and `years` stays consistent with `fyRange`.
   - Keep single missing year inside normal ranges in `story.years` with `status: 'missing'` exactly as today (sample `FY 2020-21` missing row must remain a `status: 'missing'` row — sample behavior must not change).
2. Group consecutive missing FYs into ranges in `detectMissingYears` (`issues.ts:231–255`):
   - `groupConsecutiveFys(missingFys)` groups runs where `startOf(next) === startOf(prev) + 1`.
   - Single-year run → keep exact current id `missing-accounts-${fy}`, message and severity (`high` for missing accounts gap as today so sample output and tests stay identical — verify sample only has 1 missing year `2020-21` so sample issues list is unchanged!). Multi-year run → `id: missing-accounts-${start}-${end}`, message `"No accounts filings found for ${fys.length} consecutive years (${start} to ${end})."`, `handling` explaining MCA AOC-4 gap and whether filings may simply be outside dataset. Severity `high` (or `medium` if gap > 10 from bounded gaps — keep consistent with severity filter counts).

**Acceptance tests & measurements:**
- Unit: `fyRange`/gap builder on `'1800-01'`..`'2024-25'` produces no `'1999-00'`, `years` contains all real FYs, no missing FY duplicates; consecutive missing FYs `2020-21, 2021-22, 2022-23` produce **1** grouped range issue while isolated `2020-21` still produces `missing-accounts-2020-21` (sample `logic.test.ts` & `expected_values.json` checks unchanged).
- Browser stress re-test on 5,000-record JSON (~half invalid, <1 MB):
  - Render time (`performance.now()` around load click → React commit / settled DOM) drops from **2,459 ms** to **well under 400 ms** (target `< 250 ms`).
  - Total DOM element count `< 5,000` (was 32,807); `li` inside **closed** `<details>` is **0** (was 2,510).
  - Max unplaced ID paragraph length `< 600` chars (was 24,516); page height `< 60,000 px` on collapsed default view (was 492,660 px).
  - `"Back to the sample"` still restores default sample cleanly in `< 300 ms`.

---

## P3.2 — Optional: Outlier auto-correction v2 (`Q-H1` full closure)

**Do only if ahead of schedule (before 15:00 IST). Phase 1 `P1.9` already warns on endpoint and upward unit anomalies so the `−98.9%` silent-collapse lie is no longer silent.**

**Files:** `src/logic/issues.ts` (`correctUnitOutliers`, lines ~152–228), `src/logic/story.ts` (optional YoY caveat), `src/logic/logic.test.ts`.

**Current verified limitations:**
- Loop `for (let i = 1; i < accounts.length - 1; i++)` (`issues.ts:159`) skips first and last account rows.
- Guards at `169–171` skip neighbours with `revenueLakh <= 0` or `null` (loss/zero-revenue years are skipped).
- Detection `175–180` only tests `candidate < neighbour / OUTLIER_RATIO` (downward) and never upward slips.

**Spec (only if upgrading):**
1. Keep existing interior downward auto-correction path **byte-identical in outcome** for sample `S1239` (`expected_values.json` and all 17+ existing tests must pass unchanged — assert explicitly in tests).
2. Endpoint handling (`i === 0` or `i === last`):
   - Compare candidate against its **single nearest neighbour with non-null `revenueLakh > 0`** (within next 2 non-null rows).
   - Auto-correct downward endpoint ONLY when ratio `>= OUTLIER_RATIO` AND declared unit is `'crores'`/`'crore'` or `'rupees'` such that converting with alternative canonical unit brings it inside `NEIGHBOUR_BAND` of that neighbour AND no other canonical unit fits uniquely (same uniqueness test as interior code — reuse the existing candidate-fit loop by extracting `fitUniqueUnit(candidate, referenceRevenues)` helper shared by interior and endpoint cases). Never auto-correct based on one neighbour if multiple units fit.
3. Upward anomalies (`candidate > median(neighbours) * OUTLIER_RATIO`):
   - Use `fitUniqueUnit` against neighbour revenues; auto-correct **only** if a unique canonical unit fit exists, otherwise rely on Phase 1 `P1.9` warning. Do not auto-correct merely because growth was high (a real 20x growth year can be genuine — if ambiguous, keep warning-only).
4. Neighbour selection when immediate neighbours have `null`/zero revenue: expand reference window to up to 4 nearest accounts rows with `revenueLakh !== null && revenueLakh > 0` on either side rather than giving up.

**Acceptance tests:** sample unchanged; first-year and latest-year clear unit slip with unique fit auto-corrects and sets `correction`; ambiguous two-unit fit does NOT auto-correct (keeps `P1.9` warning); all zero/null neighbours do not throw (`NaN` never enters `story`).

---

## P3.3 — Print / Save as PDF ("Client Brief") (`U3` — your original #3)

**Files:** `src/index.css` (`@media print`), `src/components/Summary.tsx` (or a small toolbar button placed next to Download JSON / summary header), optionally `src/App.tsx` and `src/components/Issues.tsx` / `Charts.tsx` for print classes.

**Feature spec (from your plan):**
`@media print` rules (hide nav + paste/upload; keep story, KPIs, table, issues) + a `"Print / Save PDF"` button.

**Critical cross-feature guards (why this is in Phase 3 after `U1` and `U8`):**
1. **Filters must not silently remove content from a printed client brief.** If `U1` severity filter or `U6` timeline filter is active and unmounts cards, `window.print()` prints an incomplete brief without warning.
   - Best solution: in Phase 2 we recommended rendering filtered-out `<li>`s with `hidden print:block` (Tailwind `print:` variant). Verify in `dist/assets/*.css` that `@media print` `.print\:block` exists. If `U1`/`U6` used conditional unmount instead, add a `beforeprint` listener in `App.tsx` that temporarily resets `issueFilter` and timeline filter to `'all'` (and restores them in `afterprint` — note some browsers fire `beforeprint` asynchronously; simplest reliable pattern is CSS `print:block` on `hidden print:block` items so DOM is always complete). Pick ONE method and verify actual printed preview page count/contents.
2. **Lazy charts (`U8`) readiness before printing:** if `U8` lazy-loads `Charts`, disable the `"Print / Save PDF"` button while charts have not yet mounted (`chartsReady` state passed up via `onReady` callback from `Charts` `useEffect`, or use `React.lazy` preload on hover + disable until resolved) — otherwise PDF prints the `Suspense` placeholder box!
3. **Chart window in print:** if >15 years and `showAll === false`, ensure printed PDF doesn't mislead about window:
   - Either show full table in print via `print:block` on a full table OR simply print the chart + table currently shown with the Phase 1 caption `"latest 15 of 20 financial years"` clearly visible (keep caption visible in print). Do not print a chart showing hatched FY `X` with footnote text naming hidden FYs (already fixed in Phase 1).

**`@media print` CSS spec (`src/index.css`):**
```css
@media print {
  html, body {
    background: #ffffff !important;
    color: #111827 !important;
    overflow-x: visible !important;
    font-size: 11pt;
  }
  .no-print {
    display: none !important;
  }
  .print-only {
    display: block !important;
  }
  * {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  section, .print-card {
    break-inside: avoid-page;
  }
  .print-allow-break {
    break-inside: auto !important;
  }
}
```
Apply classes in JSX:
- `no-print`: sticky nav bar (or keep just company name/title at top via a `.print-only` header `"FileSure Company Story — Client Brief · <date>"` + source note `"Generated locally from uploaded JSON. Verify flagged figures against original MCA filings."`), `LoadData` upload/paste card (`<section>` or wrapper `className="... no-print"`), severity filter chips group, timeline filter chips group, chart toggle buttons (`As filed` / `Corrected` and `Show all years` — print in `Corrected` mode or current mode with clear label), raw JSON `<details>` card (hide whole raw dump in print — client brief doesn't need 5,000 raw records; add `print:hidden` on raw section wrapper and optionally a one-line `.print-only` note `"Raw filing JSON omitted from print view; available via Download JSON."`), pagination `Previous`/`Next` bars on `Issues` (when printing full audit list — if `Issues` pagination unmounts cards beyond page 1, printed brief would only show 20 cards!).
  - **Important interaction `P3.1` pagination + `U3` print:** `Issues` paginating 20 cards per page conflicts with printing ALL issues! Solve cleanly: keep all `<li>` cards mounted and hide off-page ones with `hidden` on screen and `print:block` in print (`className={`${onCurrentPage ? '' : 'hidden'} print:block`}`), hiding only pagination buttons via `no-print`. Same for RawList — or hide RawList in print. Document this clearly for the implementer: any paginated/filtered issue list that must print in full should hide off-screen items with CSS (`hidden print:block`) rather than unmounting, OR expand page size to all when printing via `beforeprint`.
- Use `break-inside: avoid` on KPI cards, summary card, individual issue `<li>` cards, and chart wrappers; allow `ol` audit list itself to break across pages (`break-inside: auto` on `<ol>` — don't put `break-inside: avoid` on the whole tall `<ol>` or browser pushes a giant blank gap!).
- Print button placement & behavior: place next to `"Download JSON"` or in Summary header actions (`App.tsx` nav or `Summary.tsx` top-right): `<button type="button" onClick={() => window.print()} className="no-print min-h-[44px] ...">Print / Save PDF</button>` — label visible text `"Print / Save PDF"` (browsers open native print dialog where destination = "Save as PDF"). Show disabled tooltip `"Preparing charts..."` if lazy chart not ready yet.

**Acceptance check:** Use Playwright/Chrome `page.pdf({ path: ..., format: 'A4', printBackground: true })` (or `agent-browser` print-to-PDF if supported) on default sample AND while `High priority` filter chip is active:
- Saved PDF contains Summary story, KPIs, Capital/Loan strips, full table (with caption), and **all** issue cards (not just filtered ones), no upload/paste form, no nav bar, no empty pages caused by giant `break-inside: avoid` containers, charts rendered (not Suspense box).

---

## P3.4 — Lazy-load `Charts` (`U8` — your original #8) & chunk split (`Q-L6`)

**Files:** `src/App.tsx` (or wherever `<Charts>` is rendered), `vite.config.ts` (only if manual chunk tuning needed — keep minimal), `src/components/Charts.tsx` (`export default` or named lazy compatibility).

**Feature spec (from your plan):**
Lazy-load `Charts` (Recharts is the heavy dependency causing the 590 kB single-chunk build warning) so initial JS payload is smaller and first paint faster.

**Change spec:**
1. In `App.tsx`: replace static `import { Charts } from './components/Charts'` with:
   ```tsx
   const Charts = lazy(() => import('./components/Charts').then(m => ({ default: m.Charts })))
   ```
   (keep named export in `Charts.tsx` — no need to change exports — use `.then(m => ({ default: m.Charts }))` to adapt). Import `lazy, Suspense` from `'react'`.
2. Wrap `<Charts ... />` in `<Suspense>` with a **layout-stable skeleton** matching chart card dimensions (avoid Cumulative Layout Shift):
   ```tsx
   <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-line bg-white p-6 text-sm text-muted" role="status">Loading charts…</div>}>
     <Charts ... />
   </Suspense>
   ```
   Ensure the wrapper div doesn't change section `id` anchors (`id="charts"` stays on outer section in `App.tsx`).
3. If `vite.config.ts` uses default config, Vite automatically splits dynamic import of `Charts` (including Recharts) into a separate async chunk. Verify `npm run build` output: main `index-*.js` chunk drops dramatically (target main entry `< 250 kB` minified, separate charts chunk loaded lazily) and the `> 500 kB` chunk warning disappears or drops (if Recharts chunk itself exceeds 500 kB, add `manualChunks: { recharts: ['recharts'] }` in `vite.config.ts` `build.rollupOptions.output` so vendor chart lib splits cleanly — only add if warning persists).
4. Respect `prefers-reduced-motion` or keep default — no visual regression expected after chunk loads.

**Acceptance checks:**
- `npm run build` succeeds with clean chunking; run production preview:
  ```powershell
  npx vite preview --port 4173 --host 127.0.0.1
  ```
  (Run as separate background process; **never kill PID 31124 on port 5173**. Stop only your port-4173 preview afterwards.)
- Load `http://127.0.0.1:4173/` in fresh browser: initial page renders summary immediately, charts appear < 1s later with correct bars and hatching, `"Download JSON"` works, all Phase 2 filters/toggles work on built bundle, Print PDF (P3.3) shows charts.
- Mobile 360px and 320px check on preview build: zero horizontal overflow, zero overlapping X-axis ticks.

---

## P3.5 — Remaining polish, accessibility & copy-truth batch (`Q-L2`, `Q-L3`, `Q-L4`, `Q-A11Y`, `Q-M3` leftovers, `Q-ARCH`)

**Files:** `src/components/Charts.tsx`, `src/components/RawList.tsx`, `src/components/Issues.tsx`, `src/index.css` or `index.html`, `index.html`, `package.json`, `src/logic/logic.test.ts` (or new `src/logic/dom.test.ts` — check test runner first!).

1. **`package.json`:** add `"engines": { "node": ">=20" }` (or `"^20.19.0 || >=22.12.0"` matching Vite 7 — check installed Vite version in `package.json` first and match its engine range). Also add a `"test"` script check — confirm `"test"` runs `node --test` or `vitest` (check `package.json` scripts and `vite.config.ts` before adding any DOM test — **do not add Vitest + jsdom dependencies blindly**).
2. **Test runner reality check (`Q-A11Y`):**
   - Current `npm test` runs Node's built-in test runner against `.ts` files (17 tests in `src/logic/logic.test.ts` — verify via `package.json`). Node's test runner has **no DOM** by default.
   - Don't install heavy jsdom just for one test at deadline. Instead:
     - Keep existing XSS unit tests honest by renaming/adjusting any overpromising test name at `logic.test.ts:222–228` from implying DOM XSS prevention to `"preserves literal HTML-like strings without executing them (rendered as text by React)"`.
     - Perform the real DOM XSS verification in your browser check script (already proven safe: `window.__xss` null, 0 `<script>`/`<img>`/`[onerror]`/`svg[onload]` nodes inside `#root`) and record a short note + command in `README.md` QA section so reviewers see actual verified evidence.
3. **Chart accessibility (`Q-L3`):** in `Charts.tsx`, wrap each `ResponsiveContainer` chart in `<div role="img" aria-label="Bar chart of yearly revenue from FY X to FY Y. Full figures are in the table below.">` (and profit equivalent) — putting `role="img"` + descriptive `aria-label` on a wrapper `div` reliably hides inner SVG noise from screen readers while describing the chart. Add `scope="col"` to every `<th>` in `Charts.tsx` table and `RawList` tables if any. Keep existing table fallback.
4. **Favicon (`Q-L4`):** in `index.html` `<head>` add an inline data-URI SVG favicon (tiny 32×32 rounded teal square with white `F` or bar motif — zero network dependency, eliminates `/favicon.ico` 404). For Google Fonts external link: keep if time is tight (it works, just external), or add `font-family` system fallback stack in `src/index.css` (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`) so offline/blocked-font environments still look clean. Self-hosting font files is optional — skip if not trivial.
5. **Copy-truth leftovers (`Q-M3`, `Q-H7`):**
   - `Issues.tsx:23` subtitle promises `"why it matters"` — either add a short `whyItMatters` field on `Issue` in `types.ts` + populate for main issue types in `issues.ts` (unit correction, loan conflict, missing accounts, revision, duplicate, validation) and render it, OR simpler (5 words edit): change subtitle to match actual content `"What we found, which filings it affects, and how we handled it."` (Choose edit to subtitle — honest, zero risk, takes 10 seconds.)
   - `RawList.tsx:37` claims `"Every record exactly as it appeared in the JSON"` — but `story.events` is sorted by filing date and `view.ts:64–69` `formatRawValue` truncates strings >160 chars. Fix copy to: `"Original filing values as received (sorted by filing date for reading; values longer than 160 characters are shortened — use Download JSON for the exact original text)."` Also ensure `"Download JSON"` button is referenced or linked right there.
   - `RawList` or Data audit ordering: mention if records are sorted vs original input order (Timeline order is chronological by design — that's good, just describe it honestly).
6. **Tap-target README claim consistency (`Q-L2`):** measure nav links (44px after P1.8), Download JSON button (44px), Print button (44px), chips (44px). For `sm:` timeline inline badges: either set them to `min-h-[40px]`/`44px` OR update `README.md` line 71 from `"44px minimum tap targets"` to `"44px minimum touch targets on primary buttons, navigation links, and filter controls"` so README statement is 100% true under measurement.

**Tests:** run full `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. Browser check `document.querySelectorAll('link[rel="icon"]').length === 1`, table `<th scope="col">` present, `role="img"` wrappers present.

---

## P3.6 — Complete & Verify `ai-chats/` Evidence (USER-ONLY for exports/links; AI can audit files you put there)

**Weight at stake:** AI steering = **35 / 100 points** + brief explicitly says `.md` transcripts in `ai-chats/` + share links + **no fabricated transcripts**. Treat this as top priority alongside live deploy.

**Where things stand (verified on 30 Dec):**
- `ai-chats/README.md` line 16 references filenames that do not exist (`01-deepseek.md` etc.) and links to a directory instead of files — fix index links to exact repo-relative file paths that exist on disk.
- **Prompt-only files wrongly marked as exported transcripts:**
  - `ai-chats/01-research/01-initial-research-prompt.md` and `02-research-and-execution-prompt.md` — README status says `Prompt saved *(add full chat export + share link)*`.
  - `ai-chats/02-build/00-planning-prompt.md` — Claude planning prompt only (has Claude share link, still export `.md`).
  - `ai-chats/03-qa/01-qa-prompt.md` — Gemini QA prompt only (`*(export full session transcript as .md)*`), even though `ai-chats/README.md` credits Gemini for `"QA Testing, Bug Fixes, UI Polish & Reviews"`.
- **`01-build-prompt.md` provenance mismatch:** README says `Saved *(covered in 02-opencode-build-session.md)*`, but its prompt text (`"I need to build a company story dashboard for this task."`) **does not appear anywhere in `02-opencode-build-session.md`** (verified by exact substring search in Python). Fix by exporting the actual build chat where that prompt was sent (or linking the real OpenCode/Claude session that contains it) and correcting README's claim — never paste a synthetic session to fake it.
- **Duplicate PDFs:** `ai-chats/01-research/reports/` has `02-perplexity-research-report.pdf` and `FileSure Company Story — Research Report.pdf` — both are **1,035,766 bytes** (different sha256 due to metadata, em-dash filename in one). Remove or clearly label duplicate (`git rm` the redundant copy if both are the same Perplexity report; keep clean ASCII filenames like `02-perplexity-research-report.pdf`).

**Checklist to complete:**
- [ ] Save real `.md` exports (Claude web "Copy"/export or browser print-to-markdown extension / official export, ChatGPT export, Perplexity copy thread → `.md`, Gemini copy/export via Google Takeout or extension, DeepSeek copy/export) for every AI conversation used. Do not strip or rewrite content inside exported transcripts.
- [ ] Put files into logical `ai-chats/01-research/`, `02-build/`, `03-qa/` folders with clean ASCII names (no em-dashes in filenames — links with `%E2%80%94` break easily).
- [ ] Export the AI coding sessions you used to implement Phases 1–3 (OpenCode session export + browser share link if applicable) — reviewers love seeing iterative prompts like your 3 phase specs driving fixes.
- [ ] Fix **ChatGPT share link** (`https://chatgpt.com/share/6b351b8e-9a3c-83e8-b011-de2a39729f2f`): verified to show `"Unable to load app preview"` / `"ChatGPT is temporarily experiencing issues"` with **no report text** (Deep Research connector preview fails). Create a fresh share link from a message view that displays report text directly, or point to the `.md` export + a working conversation share link. Test in Incognito.
- [ ] Fix **Perplexity share link** (`https://www.perplexity.ai/session/67dab3c7-d86a-453f-8bd0-959330fd87e0`): replace internal `/session/` URL with public Share URL from Perplexity's Share button. Test in Incognito.
- [ ] Verify **DeepSeek** (`https://chat.deepseek.com/share/cap2jha2nlgj3qbxzf`) and **Claude** (`https://claude.ai/share/a9d71f95-117f-4c37-8eb5-d2a56ade13b4`) in **Incognito window** (not normal window with cookies): confirm full conversation/report renders.
- [ ] Update `ai-chats/README.md` table so every row's **status claim is literally true** (e.g. `Full chat exported (.md) + share link verified signed out` only when both exist and were tested), every file link points to a real file (check every relative link target exists with a script), and brief prompt-vs-transcript labels are honest.
- [ ] Add a short honest section to `ai-chats/README.md` on **how you steered AI**: e.g., research-first (competitor & MCA form domain research) → planning review → staged build prompts → independent QA loop (this multi-role QA audit + 3-phase fix specs) → verification of fixes with regression tests. This directly hits the 35-point criterion.
- [ ] **Secret scan before pushing:** run a search across `ai-chats/` and repo for `sk-`, `ghp_`, `api_key`, `Authorization`, `Bearer `, cookies/passwords and any personal info you don't want public.

---

## P3.7 — Full Production Verification on the LIVE Vercel URL (After Final Merge & Deploy)

Run all checks on **`https://<your-actual-vercel-url>`** in a fresh browser profile / Incognito, not just `localhost`:

1. **Load & speed:** Page loads over HTTPS with no mixed-content warnings; initial summary visible promptly; charts render; no console errors or React warnings.
2. **Default sample correctness:**
   - Revenue/profit KPIs, latest FY, loss years, and missing-year handling match `src/data/expected_values.json` (compare exact fields from that file — do not eyeball).
   - Summary sentences have no contradictions (counts sum, part-year note explained on `+423.9%` jump, correct grammar).
   - Capital & Ownership strip and Loans & charges strip match underlying filings/timeline cards.
3. **Mobile & desktop layout (`1280px`, `360px`, `320px`):**
   - Zero horizontal overflow (`document.documentElement.scrollWidth <= clientWidth + 1`).
   - Zero overlapping X-axis tick labels on revenue and profit charts.
   - Tap targets ≥44px on nav links, buttons, filter chips.
   - Contrast still clean with active chip/toggle states (`bg-accent text-white` active chip vs `bg-white text-ink` inactive — spot check active chip text contrast ≥4.5:1).
4. **Interaction suite:**
   - `Download JSON` downloads `filings.json` with exact expected content.
   - Paste invalid JSON → alert banner, last good view preserved → click valid preset → banner clears, view updates.
   - Upload `{}` → specific missing `filings` message, keeps previous view; upload `{"filings":[]}` → clean empty state with 1 Back button → Back restores sample.
   - Long strings (200-char ID/lender) → no page sideways pan.
   - Upload messy preset via drag-drop / file picker → corrections, loan strip, capital strip, issues all populate.
   - Filters (`U1`, `U6`), As-filed toggle (`U2`), Print/PDF (`U3` — generate PDF via Ctrl+P → Save as PDF and open it to verify pages contain charts, table, and all issues).
5. **Accessibility quick pass:** Tab through header, presets, filter chips, chart toggles, pagination — visible focus outline on every control; buttons activate with Enter/Space.

---

## P3.8 — Record 5–10 Minute Video (Camera On, Plays Signed Out) — USER ONLY

**Brief requirements (`tmp/project-reqs`):**
- **5 to 10 minutes** duration (aim **7:00–8:30** — comfortably inside window).
- **Camera on** (your face visible in webcam bubble / picture-in-picture — use OBS, Loom, or Windows screen recorder with webcam overlay; verify face is visible in final file, not just mic audio).
- **Plays signed out** — if uploading to **YouTube, set visibility to `Unlisted`, NEVER `Private`** (Private requires your Google login). If uploading to Google Drive, set **Share → General access → Anyone with the link → Viewer** (not "Restricted"). Test by opening the link in an Incognito window before submitting.

**Run-of-show script (target ~8 minutes — do one rehearsal, then record in one take):**

| Time | Segment | Exact things to say & show on screen |
| --- | --- | --- |
| 0:00–0:45 | Intro & framing | Camera on, briefly introduce yourself and say what you built for FileSure: turns messy MCA filing JSON into a plain-English company story for a business owner, works locally in browser with zero backend/storage. Open **live Vercel URL** (not localhost) in Incognito window. |
| 0:45–2:15 | Default company story walkthrough | Scroll top-to-bottom slowly: FY-by-FY summary in plain English, KPI cards, Capital & ownership strip (`2 → 2 → 5` shareholders, raises, ₹/share), Loans & charges status, revenue/profit charts (point out hatched bar = corrected unit, legend), table, timeline (point out FY `2020-21` missing year gap — shown honestly, never estimated). |
| 2:15–3:15 | Hidden data problems & handling | Scroll `"What's wrong in the data"`: show unit correction (`S1239` filed vs corrected numbers, matching hatched bar and badge anchor — click badge link from timeline or card to show anchor works), duplicate detection, missing year, loan date conflict (explain why we hedge and tell user to check CHG-1/CHG-4 dates rather than silently guessing). Use **Severity filter chips** (`High priority` → `All`) to show filtering. |
| 3:15–4:30 | Handling wrong, empty, real & messy inputs | Paste invalid JSON `{bad` → error banner appears, **last good view stays**. Click messy sample preset → different company loads with warning note, unplaced record shown safely, no crash. Click `"As filed"` toggle on chart → `S1239` shows raw as-filed height vs corrected. Mention Download JSON → show downloaded `filings.json` in folder quickly. |
| 4:30–5:30 | Phone-sized & real-world usability | Resize browser to phone width (~360px) using DevTools device toolbar (or show actual phone via screen mirror — DevTools responsive mode is clear and reliable): show story, charts with non-overlapping year labels, filter chips, no sideways scrolling. Click **Print / Save PDF** and show generated clean client brief preview. |
| 5:30–7:00 | Architecture, tests & live-round readiness | Briefly switch to VS Code (1–2 minutes max): show folder structure `src/logic` (`parse` → `normalise` → `issues` / `loans` → `story` → `view`) vs `src/components` (dumb UI). Explain pure functions, `uid` identity, `formKind` classifier for MCA codes (`AOC-4`, `MGT-7`, `CHG-1`), `pairLoans` FIFO matching shared between conflict cards and status summary. Run `npm test` live in terminal → green tests. |
| 7:00–8:15 | AI steering (35-point story!) | Show `ai-chats/` on GitHub and your `ai-chats/README.md`: explain how you used different models for different strengths — Perplexity/ChatGPT/DeepSeek for MCA domain & competitor research, Claude for planning, OpenCode/Claude/Gemini for build and independent QA loops. Show a real example of catching a wrong AI output and correcting it with evidence (e.g., caught false loan conflicts from lender-only matching and replaced with `pairLoans`; fixed revision numbers computed before unit correction). Emphasize you verified outputs with tests and manual browser QA, not blind trust. Close with 1-sentence wrap-up. |

**After recording:**
- [ ] Watch the whole video back (check audio clarity, camera visible throughout, no awkward 3-minute dead air, duration between 5:00 and 10:00, no secrets/passwords visible on screen — close password managers/email tabs before recording!).
- [ ] Upload and set public/unlisted access; paste link into an Incognito window and press Play (confirm video plays with sound and camera).

---

## P3.9 — Final README, Repository & Submission

1. **Update `README.md` (top section):**
   - `Live link:` real Vercel production URL (verified in Incognito).
   - `GitHub repo:` real GitHub URL.
   - `Demo video:` real video link (verified plays signed out).
   - `AI chats:` link to `ai-chats/README.md`.
   - Replace screenshot placeholder with a real clean screenshot of final UI (desktop view showing story + charts — save as `docs/screenshot.png` or `public/screenshot.png` and reference correct relative path, NOT gitignored `tmp/` or local `C:\Users\...` path!). Verify image renders on GitHub page after pushing.
   - Ensure README architecture & QA sections match final code (mention new tests count accurately — run `npm test` and write the real number, e.g. `"npm test — N/N passing"` after counting output; mention key features added in Phase 2/3: loan/capital summaries, filters, as-filed chart toggle, drag-drop & presets, print/PDF brief).
2. **Verify clean repo hygiene:**
   - `git status` clean (no untracked temp scripts, `node_modules`, `.vercel` ignored — check `.gitignore` includes `.vercel` or add it, `tmp/` is gitignored).
   - `git branch` — ensure `main` has all phase merges pushed to `origin/main` and Vercel production deployment corresponds to latest `main` commit (`git rev-parse main` matches deployed commit SHA on Vercel dashboard).
3. **Final gate (PowerShell):**
   ```powershell
   npm test
   npm run typecheck
   npm run lint
   npm run build
   git log --oneline -5
   git push origin main improvements
   ```
4. **Submit at `https://careers.filesure.in/project/send`** ("Send your work"):
   - Fill every required field carefully (name, email matching your application, GitHub URL, Live URL, Video URL, AI chat/share links fields if separate fields exist).
   - Double-check for trailing spaces or typos in pasted URLs — test each URL by pasting into Incognito.
   - **Click submit before 9:00 PM IST on 31 Dec 2026** (hard deadline is 11:59 PM IST — leave 3 hours buffer for form issues, slow uploads, or link typos).
   - Take a screenshot of the submission confirmation page for your records.
