# FileSure · Company Story

**Nine years of company filings, readable in a minute.**

A list of MCA forms does not tell a business owner much. This page turns one made-up company's filings into a plain-English story, and shows where the data cannot be taken at face value.

**Live page:** https://filesure-hazel.vercel.app/ · **AI chats:** [ai-chats/](./ai-chats/README.md)

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshot-desktop.png" alt="Overview and Summary" width="100%" />
      <br /><sub><strong>Overview</strong> — Executive summary, capital &amp; loans strip</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshot-desktop-charts.png" alt="Financials charts and table" width="100%" />
      <br /><sub><strong>Financials</strong> — Corrected vs As-filed charts &amp; YearExplorer</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshot-desktop-issues.png" alt="Data checks and anomaly audit" width="100%" />
      <br /><sub><strong>Data checks</strong> — Severity filters, As-filed vs Corrected &amp; unplaced rows</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshot-analysis.png" alt="Upload and custom JSON analysis view" width="100%" />
      <br /><sub><strong>Custom JSON Analysis</strong> — Drag-and-drop / paste into <code>#/analysis</code></sub>
    </td>
  </tr>
</table>

## The story in this file

Tarangini Packaging grew from ₹18.4 lakh revenue in its first, part year (FY 2016-17) to ₹1,124.6 lakh in FY 2024-25. It made a loss in two years. But three things need a second look before anyone relies on that line:

| What looks wrong | What the page does |
|---|---|
| FY 2023-24 revenue reads ₹8.91 lakh, between ₹638 lakh and ₹1,124.6 lakh | Reads it as crores, marks the bar as corrected, and keeps the filed figure one click away |
| A loan is marked repaid (June 2019) before it was registered (January 2020) | Keeps both dates as filed and flags the conflict |
| There are no accounts for FY 2020-21 | Shows a gap, not a zero, and makes no estimate |

<details>
<summary><strong>Every other problem found, and how it is handled</strong></summary>

| Problem | Handling |
|---|---|
| Accounts filed in rupees, lakhs and crores | All converted to ₹ lakh |
| Filing `S1081` appears twice | Counted once; both copies stay in the raw list |
| Two date formats | Both parsed; anything else is reported |
| FY 2021-22 filed, then revised | Revised figures used; the difference is shown |
| Records out of order | Sorted by filing date |
| Annual returns missing for several years | Reported as "not in this file" |

</details>

## What you can do with it

- Read the summary, then switch across **Overview**, **Financials**, **Timeline**, and **Data checks**.
- Click any chart bar or table row to open **YearExplorer** with that year's figures, events, problems, and original filings.
- Switch the charts between **Corrected** and **As filed**, and jump straight from warnings to the affected year.
- Load or paste your own JSON (processed in your browser, never uploaded), download the JSON, or print a complete client brief.

## Mobile View & Architecture Flow

<table>
  <tr>
    <td width="300" valign="top" align="center">
      <img src="docs/screenshot-mobile-360.png" alt="The page at 360px wide" width="280" />
      <br /><sub><strong>360px Mobile</strong> — Zero horizontal overflow, 44px tap targets</sub>
    </td>
    <td valign="top">

```text
  Raw JSON (file / paste / sample)
        │
        ▼
  parse.ts ─────────► Size (<1 MB), shape & BOM checks
        │
        ▼
  normalise.ts ─────► Dates, FYs, units (₹ lakh), MCA codes
        │
        ▼
  loans.ts ─────────► Lender + amount pairing & date conflicts
        │
        ▼
  issues.ts ────────► Duplicates, revisions, outliers, gaps
        │
        ▼
  story.ts ─────────► YearRows, summary narrative & counts
        │
        ▼
  React UI (4 Tabs) ─► Overview · Financials (+YearExplorer)
                       Timeline · Data checks · Print PDF
```

| Step | Module |
|---|---|
| Size & shape checks | `src/logic/parse.ts` |
| Dates, FYs, units, MCA codes | `src/logic/normalise.ts` |
| Loan & repayment matching | `src/logic/loans.ts` |
| Duplicates, revisions, outliers, gaps | `src/logic/issues.ts` |
| Yearly figures & narrative | `src/logic/story.ts` |
| 4-Tab UI & YearExplorer | `src/components/` |

    </td>
  </tr>
</table>

**Decisions**

- **No backend.** All financial parsing and audit logic stays in the browser.
- **No AI at runtime.** Deterministic templates guarantee the same input produces the same story.
- **Nothing is changed silently.** Every unit correction is labelled and the source JSON is preserved.

## The one judgement call

If a year's revenue is more than 20 times smaller than both neighbouring years, and exactly one other unit brings it back into range, the page converts it and says so. A real collapse followed by a full recovery would look the same, so the figure should be checked against the original filing.

## Known limits

- Only revenue and profit are modelled, with no balance sheet or cash flow.
- Conflicting accounts with no "Revised" note use the latest filing and are flagged.
- Loans are matched by lender and amount, not by a charge ID.

## Run it

Needs Node 20 or newer.

```bash
npm ci
npm run dev      # local page
npm test         # tests
npm run build    # production build
```
