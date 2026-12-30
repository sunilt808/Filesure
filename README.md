# FileSure Company Story

Static, mobile-first story of a made-up company, **Tarangini Packaging Private Limited**, built from its `filings.json`. Revenue and profit are shown in ₹ lakh (100 lakh = 1 crore); loans, allotments, and capital are shown in ₹ (with lakh/crore equivalents where shown). Nothing leaves your browser; there is no backend, login or database.

- **Live link:** add your Vercel URL here after deploy (build `npm run build`, output `dist`, configured in `vercel.json`).
- **AI chats:** [ai-chats/README.md](./ai-chats/README.md)

## Screenshots

<table>
  <tr>
    <th align="left">Desktop (1280px)</th>
    <th align="left">Charts &amp; Legend (1280px)</th>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshot-desktop.png" alt="Desktop view" width="440" /></td>
    <td valign="top"><img src="docs/screenshot-desktop-charts.png" alt="Charts view" width="440" /></td>
  </tr>
  <tr>
    <th align="left">Analysis View (<code>#/analysis</code>)</th>
    <th align="left">Mobile (360px)</th>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshot-analysis.png" alt="Analysis view" width="440" /></td>
    <td valign="top"><img src="docs/screenshot-mobile-360.png" alt="Mobile 360px view" width="220" /></td>
  </tr>
</table>

## Run and test

```bash
npm install
npm run dev        # local dev server
npm test           # Vitest unit tests
npm run typecheck  # TypeScript check
npm run lint       # ESLint
npm run build      # production build to dist/
```

Real output from this build:

```text
> vitest run
✓ src/logic/logic.test.ts (39 tests)
Test Files  1 passed (1)
     Tests  39 passed (39)

> tsc -b --noEmit        (no errors)
> eslint .               (no errors)
> vite build             ✓ built in 3.87s
```

Every yearly figure is asserted against `src/data/expected_values.json` (revenue, profit, margin, YoY change, filing ID and the FY 2020-21 gap).

## Data flow

```text
filings.json / user's file
  → parse      src/logic/parse.ts       (1 MB cap, valid JSON, filings list / bare array)
  → validate   src/logic/normalise.ts   (per record; bad values listed, good ones kept, MCA form kinds)
  → normalise  src/logic/normalise.ts   (ISO + DD/MM/YYYY dates, derived FY, unit → lakh)
  → loans      src/logic/loans.ts       (lender/amount FIFO pairing, partial repayments & conflicts)
  → resolve    src/logic/issues.ts      (duplicates, revisions, unit outliers, missing ranges, grouped validation)
  → story      src/logic/story.ts       (yearly rows, calendar-adjacent YoY, capital & loan summaries, sentences)
  → React UI   src/components/* + src/logic/view.ts (formatting & display selectors in view.ts; domain calculations in src/logic)
```

`src/data/filings.json` is never edited. Every sentence on the page is a template built from the data — no AI text at runtime. Every issue has `{ id, severity, fy, filingIds, message, handling }`.

## Problems found and how they are handled

| # | Problem | Handling |
|---|---|---|
| 1 | Accounts filed in rupees, lakhs and crores | Convert to ₹ lakh using each filing's declared `unit` |
| 2 | S1239 (FY 2023-24) says ₹8.91 lakh between ₹638.0 L and ₹1,124.6 L | General unit-outlier rule reads it as crores (₹891.0 L / ₹77.0 L), marks the bar as hatched, and shows the figures as filed |
| 3 | S1081 appears twice with `29/10/2019` and `2019-10-29` | Count once, keep both in "All filings as filed" |
| 4 | Mixed date formats | Parse ISO and DD/MM/YYYY; reject and report anything else |
| 5 | No accounts for FY 2020-21 | Labelled gap, no estimate, no YoY for FY 2021-22 |
| 6 | FY 2021-22 filed twice (S1166, revised S1171) | Revised wins; show the change (+₹10.0 L revenue, −₹1.7 L profit) |
| 7 | S1190 loan repaid (2019-06-30) before S1102 registered (2020-01-20) | Keep dates as filed, flag conflict, do not claim when repaid |
| 8 | Records out of date/ID order | Sort by parsed filing date |
| 9 | Annual returns only for three FYs | Reported as "not in this file", low severity (may be a trimmed sample) |

Not flagged as errors: losses in FY 2016-17 and FY 2019-20, fast growth, the late-looking FY 2019-20 filing, and the same-day director change. FY 2016-17 is a part year (incorporated July 2016), which is noted alongside the +423.9% jump.

### One judgement call and its limit

The unit correction uses a **general rule**, not a hard-coded ID: if an account year's revenue is more than 20× smaller than both neighbouring account years, and exactly one other declared unit puts it within the neighbours' range (0.5× to 2×), we convert revenue and profit to that unit and flag the year. 20 is a judgement threshold — chosen because legitimate year-on-year changes in this dataset are far smaller (largest fall 7.6%), while a wrong unit produces a ~100× error. **Where it could be wrong:** a real business collapse that recovers immediately in the next year could meet the same ratio; we reduce that risk by requiring an alternative declared unit to fit between the neighbours, but cannot rule it out from this file alone. Profit margin does **not** prove the fix: scaling both revenue and profit leaves margin unchanged (8.64% either way).

## QA results (browser, production build)

- `360px`, `768px`, `1280px`: no horizontal page scroll (`scrollWidth <= viewport`), no console errors or page errors.
- `44px` minimum touch targets on primary buttons, navigation links, and filter controls; keyboard Tab reaches all interactive controls.
- Manual inputs verified: `[]`, `{"filings":[]}`, and whitespace-only text → `"No filings found"`; `{}` and `{"filing":[]}` → specific missing `"filings"` error alert with last good view kept; broken JSON and >1 MB input → plain message with last good view kept; bad revenue (`"abc"`, `null`, negative), unknown unit, missing FY, unknown form → flagged without crash and good rows still shown; 5,000 filings + very long 200-char strings → paginated/bounded, wraps cleanly, no `NaN`; single event / no accounts → no broken chart.
- DOM XSS verified in Chromium: HTML/script/event-handler payloads in company name, note, filing IDs, lender, and director fields render as literal text (`window.__xss` unset; `0` injected `<script>`, `<img>`, `svg[onload]`, or `[onerror]` nodes in `#root`).

## Known limits

- Revenue and profit are the only financial statement lines modelled (no balance sheet, cash flow, or expense breakdown); loans/charges, share allotments, director changes, and annual-return shareholder counts are extracted from event filings.
- Unit conversion assumes `rupees = 1/100000 lakh`, `lakhs = 1 lakh`, `crores = 100 lakh`.
- Conflicting accounts without a "Revised" note (and differing figures) use the latest filing and are flagged as uncertain.
- Annual returns without an explicit `financial_year` are placed by filing date with an estimated-FY caution and excluded from explicit-FY coverage gaps.

## AI use

AI was used to plan phases, check the data audit, and steer implementation. All chat exports belong in `ai-chats/` as unedited Markdown with share links for Claude/ChatGPT. Nothing from other candidates' repositories was used.
