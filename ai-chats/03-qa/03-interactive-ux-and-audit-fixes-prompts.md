# Post-Audit Fixes & Interactive UX Steering Prompts (Verbatim)

These are the exact verbatim prompts used after the 7-role review (`Review and audit.md`) to steer the final bug-fix pass, analysis-view loading flow, and interactive UX upgrade.

---

## 1. Fix 7-Role Audit Findings & Update Tests / README

> read complete report and fix issues in phase wise after that improve wt is listed and update ignore and readme s with tests

**Outcome:** Implemented `FIX-01`–`FIX-13` (domain hardening, `U6` print completeness, 5,000-record DOM bounds, keyboard focus rings, mobile `Load JSON` nav link, updated `README.md`, and regression tests).

---

## 2. Upload Analyze Flow & Dedicated Result View

> add after uploading either analyze btn or loading animation and result mus t open in new page not same dashboard

**Outcome:** Added explicit `Analyze filings` submission, an `Analyzing filings…` loading state, and `#/analysis` result routing with a `← Back to sample dashboard` / `Analyze another file` banner.

---

## 3. Interactive 4-Tab Layout, Year Explorer & Actionable Data Checks

> What makes it feel static is that it's one long scroll you mostly just read. I'd change that:
>
> Click a year to explore it. Tapping a chart bar opens that year's figures, events, problems and original filings together. This is the biggest improvement.
> Use four tabs (Overview, Financials, Timeline, Data checks) instead of one very long page, especially on a phone.
> Make problems actionable. Clicking a warning jumps to the affected year and shows "as filed" next to "corrected".

**Outcome:** Added [YearExplorer.tsx](../../src/components/YearExplorer.tsx), 4-tab navigation (`Overview`, `Financials`, `Timeline`, `Data checks`) with `hidden print:block` print preservation, clickable chart bars and table rows, and `Inspect FY YYYY-YY →` / side-by-side **As filed** vs **Corrected** comparisons on warnings and issue cards.
