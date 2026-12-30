# FileSure · Company Story

Turn raw MCA filings (`filings.json`) into a **1-minute company story** for CAs, lawyers, and business owners—complete with revenue/profit trends, loan & capital summaries, an explainable data-quality audit, and a printable client brief. **100% client-side; nothing leaves your browser.**

- **Live link:** add your Vercel URL here after deploy
- **AI chats & steering:** [ai-chats/README.md](./ai-chats/README.md)

---

## Screenshots

<table>
  <tr>
    <th align="left">Company Story &amp; KPIs</th>
    <th align="left">Revenue &amp; Profit Charts</th>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshot-desktop.png" alt="Desktop story view" width="440" /></td>
    <td valign="top"><img src="docs/screenshot-desktop-charts.png" alt="Desktop charts view" width="440" /></td>
  </tr>
  <tr>
    <th align="left">Data Audit &amp; Filters</th>
    <th align="left">Analysis View (<code>#/analysis</code>)</th>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshot-desktop-issues.png" alt="Desktop data audit view" width="440" /></td>
    <td valign="top"><img src="docs/screenshot-analysis.png" alt="Desktop analysis view" width="440" /></td>
  </tr>
</table>

---

## Key Features

- **1-Minute Narrative & KPIs:** Plain-English summary of growth, loss years, part-year incorporation, and flagged checks.
- **Interactive Charts & Table:** Yearly revenue and profit (₹ lakh) with hatched bars for unit corrections and an **As filed vs. Corrected** toggle.
- **Capital & Loan Intelligence:** Share allotment raises (₹/share), chronological shareholder progression, and FIFO lender/amount loan pairing (**Open**, **Partially repaid**, **Repaid**, **Date conflict**).
- **Explainable Data Audit:** Severity filter chips (**High priority**, **Check**, **Note**) with jump links from the timeline—never silently dropping or zeroing bad records.
- **Try Your Own Filings:** Drag-and-drop or paste JSON, 1-click **Clean** / **Messy** presets, dedicated `#/analysis` view, **Download JSON**, and **Print / Save PDF** client brief.

---

## Architecture & Data Flow

```text
filings.json / user's file
  → parse      src/logic/parse.ts       (1 MB cap, valid JSON, filings list / bare array)
  → validate   src/logic/normalise.ts   (per-record checks, MCA codes: AOC-4, MGT-7, CHG-1/4)
  → normalise  src/logic/normalise.ts   (ISO + DD/MM/YYYY dates, derived FY, unit → lakh)
  → loans      src/logic/loans.ts       (lender/amount FIFO pairing, partial repayments & conflicts)
  → resolve    src/logic/issues.ts      (duplicates, revisions, unit outliers, missing ranges)
  → story      src/logic/story.ts       (yearly rows, calendar-adjacent YoY, capital & loan summaries)
  → React UI   src/components/* + src/logic/view.ts (display & formatting only; lazy-loaded Charts)
```

`src/data/filings.json` is never edited, and every sentence is built deterministically from templates—no runtime AI calls.

---

## Problems Found & How They Are Handled

| # | Problem | Handling |
|---|---|---|
| 1 | Accounts filed in rupees, lakhs, and crores | Convert to ₹ lakh using each filing's declared `unit` |
| 2 | `S1239` (FY 2023-24) says ₹8.91 L between ₹638.0 L and ₹1,124.6 L | General 20× unit-outlier rule reads it as crores (₹891.0 L / ₹77.0 L), marks bar hatched, and keeps as-filed figures visible |
| 3 | `S1081` appears twice (`29/10/2019` and `2019-10-29`) | Count once in story; keep both in "All filings as filed" |
| 4 | Mixed date formats | Parse ISO and `DD/MM/YYYY`; unplace and report anything else |
| 5 | No accounts for FY 2020-21 | Labelled gap, no estimate, no YoY for FY 2021-22 |
| 6 | FY 2021-22 filed twice (`S1166`, revised `S1171`) | Revised wins; show delta (+₹10.0 L revenue, −₹1.7 L profit) |
| 7 | `S1190` loan repaid (`2019-06-30`) before `S1102` registered (`2020-01-20`) | Keep dates as filed, flag date conflict, do not claim when repaid |
| 8 | Records out of date/ID order | Sort by parsed filing date |
| 9 | Annual returns only for three FYs | Reported as "not in this file" (low severity) |

<details>
<summary><strong>Judgement call, QA verification &amp; known limits</strong></summary>

### Unit-outlier judgement call
If an interior account year's revenue is >20× smaller than both neighbouring account years, and exactly one other declared unit places it within the neighbours' range (0.5×–2×), revenue and profit are converted to that unit and flagged. A real collapse that recovers immediately next year could match the same ratio; profit margin is **not** used to justify the fix (8.64% either way).

### QA & security verification
- **Unit & regression suite:** `39 / 39` Vitest tests, `tsc --noEmit`, `eslint`, and `vite build` pass.
- **Responsive & accessibility:** Verified at `320px`, `360px`, `768px`, and `1280px` with `0` horizontal overflow, `44px` minimum touch targets on primary controls, and visible keyboard focus rings.
- **Edge cases & DOM XSS:** Verified empty/malformed/`>1 MB` inputs, 5,000-record stress bounds, Print/PDF completeness under active filters, and literal-text rendering of HTML/script payloads (`0` injected DOM nodes).

### Known limits
- Revenue and profit are the only financial statement lines modelled (no balance sheet, cash flow, or expense breakdown).
- Conflicting accounts without a "Revised" note (and differing figures) use the latest filing and are flagged as uncertain.
- Annual returns without an explicit `financial_year` are placed by filing date with an estimated-FY caution.

</details>
