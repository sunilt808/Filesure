# FileSure · Company Story

**Nine years of company filings, readable in a minute.**

A list of MCA forms does not tell a business owner much. This page turns one made-up company's filings into a plain-English story, and shows where the data cannot be taken at face value.

**Live page:** https://filesure-hazel.vercel.app/ · **AI chats:** [ai-chats/](./ai-chats/README.md)

![Company story, first screen](docs/screenshot-desktop.png)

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

- Read the summary, then follow the year-by-year timeline.
- Switch the charts between **Corrected** and **As filed**.
- Load or paste your own JSON. The file is read in your browser and is not uploaded.
- Download the filings, or print a brief for a client.

## On a phone

<img src="docs/screenshot-mobile-360.png" alt="The page at 360px wide" width="300">

## How it works

```text
JSON → parse → normalise → match loans → find issues → build story → React
```

| Step | File |
|---|---|
| Size and shape checks | `src/logic/parse.ts` |
| Dates, financial years, units, form codes | `src/logic/normalise.ts` |
| Loan and repayment matching | `src/logic/loans.ts` |
| Duplicates, revisions, outliers, gaps | `src/logic/issues.ts` |
| Yearly figures and sentences | `src/logic/story.ts` |
| Screens | `src/components/` |

**Decisions**

- **No backend.** The task needs none, and financial data stays on the device.
- **No AI at runtime.** Sentences come from templates, so the same input gives the same story.
- **Nothing is changed silently.** Every correction is labelled and the source file is never edited.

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
