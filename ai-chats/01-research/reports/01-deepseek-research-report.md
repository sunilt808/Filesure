# FileSure Take-Home — Research Report & Phased Implementation Plan

# Research Report & Phased Implementation Plan

How Indian company-filing systems work today, where the real gap is, and a disciplined 3-hour plan to close it.

### Contents

- Executive summary
- How existing systems work
- The gap you need to fill
- Anomaly detection design
- Technology selection
- Architecture & data flow
- Phased implementation plan
- AI steering checkpoints
- Acceptance tests
- Decisions you must confirm
This report is based on publicly available information: FileSure's own product pages, MCA XBRL filing requirements, the Indian company-data competitor landscape, and the front-end tooling ecosystem. I have not inspected your actual dataset, your dev environment, or any existing code. Anything about "how to implement" is a recommendation or a decision point to confirm — not a claim that I verified it. Section 10 lists the exact things you must check before Phase 1.

## 1. Executive summary

The hard part of this assignment is not drawing a chart. It is producing a company story that is traceable, explainable, and honest about data quality — when the raw filing data is structurally imperfect. Existing Indian company-data products (Tofler, InstaFinancials, Zauba Corp, MCA Signals) solve "find the data" and "buy a report". None of them solve " a non-finance business owner understands in one minute what happened to this company, which numbers are trustworthy, and why. " That is your product position: not another MCA data browser, but a financial-narrative tool with a first-class data-quality audit layer.

On architecture, this task strongly favours a pure static front-end (Vite + React + TypeScript + Recharts + Tailwind), deployed to Vercel. The data is one fictional company, the page must be public with no login, and the core logic is deterministic normalisation, rule-based detection and calculation. A backend would add attack surface, deployment complexity and cold-start risk without solving any real problem. FileSure's own community ecosystem already ships zero-backend static-data front-ends — this path matches the company's engineering culture.

The single biggest scoring lever is AI steering (35 points) . That does not mean "chat more with AI". It means you deliberately use AI at decision points that have judgement space — anomaly rules, financial calculations, boundary states — then actually check the output, catch real mistakes, and record the correction. Section 8 sets up three concrete checkpoints where AI is very likely to fail in finance-data tasks.

## 2. How existing systems work today

### 2.1 FileSure's own product logic

FileSure positions itself as an instant access layer over MCA data : it pulls registration, director, charge and filing-index data for 3.3M+ Indian companies from MCA21 and structures it for instant retrieval. Its API covers master data, director lists and filing indexes, and its design principle is that partial results are visible rather than hidden .

The community ecosystem around FileSure already includes a pure front-end MCA search app: ~600 records in a 61 KB CSV, imported statically via Vite ?raw , indexed in memory, with sub-millisecond queries, zero backend — and it explicitly handles duplicate-name disambiguation, former-name search, CIN decoding and Indian currency formatting (Lakhs/Crores). This tells you two things: FileSure's engineering culture accepts "no backend, static data, business logic in the browser" , and Indian-format financial presentation is an expected detail, not a nice-to-have .

What FileSure's public ecosystem does not show is a productised filing → story implementation. Search and indexing solve "find the company". This assignment solves "understand the company".

### 2.2 Why MCA filing data is structurally messy

MCA's XBRL filing rules require detailed tagging of the Balance Sheet, P&L and Cash Flow Statement, and block-text tagging of notes. So the fields exist and are extractable — but the same rules create real failure modes:

- Units are a trap. Schedule III allows rupees, thousands, lakhs, millions or crores, declared on the face of the statement and required to be consistent within one filing. In practice, unit changes across years are a common human error and a major comparability hazard.
- Calculation relationships are mandatory. The taxonomy requires totals and subtotals to follow the calculation linkbase. A mismatch is therefore itself a detectable anomaly signal, not something you should "fix".
- Wrong-tag mapping is a known systemic problem. MCA's own circulars note that random sampling found XBRL filings mapping disclosures to incorrect accounting concepts even when a suitable taxonomy element existed. This means a value can be a legitimate number attached to the wrong field — a detection category rule-based anomaly checks must cover.
- Paid-up capital inconsistencies across forms are a real-world issue, usually because a PAS-3 was not filed or the amount differs.
- xsi:nil="true" has three-way semantics. MCA requires it to mean "a value different from zero and different from fully unreported". So null ≠ 0 — it is a third state that needs its own handling.
### 2.3 The competitor landscape: what they do and don't do

| Player | Positioning | What it tells you |
| --- | --- | --- |
| Tofler | Browser-based company research: financials, ratios, risk scores, 10M+ profiles | Comprehensive, but built for professional research — not a "one-minute story" |
| InstaFinancials | Company reports + credit ratings + court cases, API-driven | Deep data, but reports are data stacks, not narrative |
| Zauba Corp | Free lookup + downloadable reports | Free tier solves "findable", not "understandable" |
| MCA Signals | Multi-year financials, ratios, financial-health view | Closest, but still dashboard-paradigm, not story-paradigm |
| screener.in ecosystem | Listed-company financial analysis; 10-year financials and 35 ratios via tools built on its exports | Proves multi-year financial comparison is validated demand — but listed companies only, not MCA private companies |

## 3. The gap you need to fill

Every existing tool either assumes the source data is trustworthy, or leaves data-quality problems inside the raw fields for the user to discover. The assignment explicitly requires: "Find the problems hidden in the data, and tell the reader how you handled them." That means the data-quality audit layer must be a first-class product feature — not a footnote, not a tooltip, not a log. If you ship a pretty Recharts dashboard without it, you miss the judgement points that carry 35 + 20 of the marks.

The gap, stated as a product promise:

- From "here are the numbers" → "here is what happened, and here is how much to trust each number."
- From "raw filing dump" → "year-by-year narrative, every sentence traceable to a field."
- From "silently cleaned data" → "original values preserved, normalised values separate, every handling decision shown."
## 4. Anomaly detection design

### 4.1 What Indian financial-fraud literature says is signal

Classic accounting red flags from Indian financial-statement-fraud research that are worth knowing (for context, not for building a fraud detector):

- Revenue vs. cash-flow divergence — net profit rising while operating cash flow does not follow.
- Receivables growing persistently faster than sales — possibly aggressive revenue recognition or deteriorating collectability.
- Non-recurring gains masking operating losses — one-off asset-sale gains making profit "look normal".
- Abnormally high growth with abnormally high margins relative to history or industry.
But for this assignment, the more important category is structural / data-quality anomalies , not fraud detection. Your rules should prioritise these:

| Anomaly type | Detection logic (example) | Handling — key: never silently modify |
| --- | --- | --- |
| Negative revenue | revenue < 0 | Flag invalid_negative_revenue ; keep original value ; exclude from trend calculation; UI shows "original value X, excluded" |
| Missing year | Gap in the year sequence | Flag missing_year ; do not interpolate ; chart shows a break; story explicitly says "data missing" |
| Zero revenue | revenue == 0 and not a newly incorporated company | Flag zero_revenue ; distinguish "genuine zero" from "not reported" using other operating indicators in the same filing |
| Duplicate filing | Same FY + form type appears more than once | Flag duplicate_filing ; keep latest (restated) as default, but keep original filings traceable in the UI |
| Unit mismatch | Declared unit differs across years for the same company | Flag unit_mismatch ; do not auto-convert ; annotate the unit change on the chart; story notes "cross-year comparability limited" |
| Calculation mismatch | Sub-items don't sum to reported total (within tolerance) | Flag calculation_mismatch ; keep reported value; do not "correct" sub-items |
| Profit sign flip | Profit last year, loss this year (or vice versa) | Not an anomaly — a story event. Generate observation: "turned to loss" / "returned to profit" |

Raw values and normalised values must be two separate fields . Normalised values are used only for calculations and charts. On JSON export, the original filing structure must be preserved intact, with normalisation/anomaly flags stored as additional metadata — never overwriting original values. This directly implements "Never silently modify original filing data."

### 4.2 Financial distinctions you must not confuse

- Revenue ≠ profit.
- Profit before tax ≠ profit after tax.
- Assets ≠ revenue.
- Liabilities ≠ expenses.
- Cash flow ≠ accounting profit.
- Missing value ≠ zero.
- Negative profit ≠ missing profit.
## 5. Technology selection

Recommendation: Vite + React + TypeScript + Recharts + Tailwind CSS, deployed as a static site on Vercel or Netlify.

#### Why zero backend

The data is a single company, small, static. Import the JSON/CSV statically and do all processing in the browser. No API latency, no cold starts, no server attack surface. FileSure's community already ships zero-backend static-data front-ends — this path matches the company's engineering culture.

#### Why TypeScript matters here

The core risk of this task is confusing null with 0, revenue with profit, assets with revenue. A discriminated union for field state ( valid / missing / nil / excluded ) forces you to handle every state at compile time instead of relying on runtime if-branches.

#### Recharts vs. alternatives

Recharts is declarative SVG, React-friendly, controllable accessibility (tabIndex, aria-label), reasonable bundle size. ECharts is more powerful but heavier and has a more imperative API; D3 is flexible but slower to build with. This task needs no complex interaction (brush, zoom, linked cursors) — Recharts is enough.

#### Tailwind CSS

Fast, consistent spacing/colour/typography tokens; responsive breakpoints ( sm/md/lg ) expressed directly in className; no CSS-in-JS runtime cost. For the "enterprise-grade, minimal, data-focused" look, Tailwind's constraints are an advantage.

#### Deployment

- Vercel — zero-config Vite/React deploy, preview URLs, free HTTPS. Currently the smoothest path.
- Netlify — also works, but note it moved to credit-based pricing; confirm the free-tier semantics if you choose it.
- GitHub Pages — needs extra config for base path and GitHub Actions; not optimal for a 3-hour project unless you already know the workflow.
- If your dataset contains hundreds of filings and complex parsing logic, pure front-end could show a perceptible parse delay on first load. But the task says "one made-up company's filings" — expect years × 1–2 filings per year . If the actual dataset is much larger, re-evaluate.
- If you want users to upload their own filing JSON as an extra feature, pure front-end can still do it (FileReader + parse), but you need input validation, size limits and error states — P2 scope.
## 6. Architecture & data flow

Pipeline, strictly separated into pure layers:

### Module boundaries

- types.ts — all domain types, including field-state unions.
- parse.ts — JSON/CSV ingestion → RawFiling[] . No business logic.
- normalize.ts — maps raw fields to semantic fields, attaches state . Pure.
- validate.ts — schema/type validation → ValidationIssue[] . Pure.
- anomalyRules.ts — each rule is a pure function (records) => Anomaly[] .
- calculations.ts — growth, margin, transitions. Pure; independent of UI.
- storyBuilder.ts — template-bound observations with traceableTo .
- export.ts — JSON download; raw section deep-equals input.
- components/ — presentational only; no calculation logic.
Do not: create giant components, duplicate calculation logic, hardcode insights, mix raw and processed data, add unnecessary dependencies, or over-abstract. The architecture above is enough.

## 7. Phased implementation plan

Assumes ~3 hours of actual execution . Priority strictly follows the marking weights: AI steering 35 → architecture 20 → functionality 20 → presentation 15 → design 10. High AI-steering marks do not mean "chat more" — they mean show evidence of "AI did X → you caught Y wrong → corrected to Z" at judgement-heavy points. Use AI deliberately where there is judgement space (anomaly rules, calculation logic, boundary states), not to generate the whole app in one shot.

P0

- Confirm the dataset file exists, its format (JSON / CSV / other), its fields, and the years it covers. Do not assume field names. Paste the actual schema and build a field-mapping table.
- Confirm Node / pnpm or npm versions, and that Vite starts in your environment.
- Decide the deploy platform (recommend Vercel). Create the project and bind the GitHub repo now — do not wait until the end.
#### AI request for this phase (keep the chat)

Ask AI to produce a field-mapping suggestion from your actual schema: which fields map to revenue, profit, assets, liabilities, year, form type — and mark the fields it is unsure about . Then you confirm/correct each field against the real data. This is itself AI-steering material: AI will likely mis-guess a field (e.g. treating total_income as revenue, or profit_before_tax as profit after tax). Your correction is the evidence.

Deliverable: FIELD_MAPPING.md — actual field ↔ semantic field ↔ unit assumption ↔ uncertainty note.

P0 — This is the core of the architecture score.

- Define TypeScript types:

```
type FieldState = 'valid' | 'missing' | 'nil' | 'negative'
                | 'excluded' | 'unit_mismatch';

interface FinancialYearRecord {
  fiscalYear: string;          // e.g. "FY2023-24"
  formType: string;            // AOC-4 / MGT-7 / ...
  source: 'original' | 'restated';
  raw: RawFiling;              // kept intact, never mutated
  normalized: {
    revenue:         { value: number | null; state: FieldState; unit: string };
    profitAfterTax:  { value: number | null; state: FieldState; unit: string };
    // ...
  };
  anomalies: Anomaly[];
}
```

- Implement rule-based anomaly detection ; each rule is a pure function (records) => Anomaly[] . Cover at minimum: negative revenue / negative profit (flag, do not modify) missing year (gap detection) duplicate FY (same form type appears multiple times) unit change (cross-year unit mismatch) nil vs 0 distinction profit sign flip (as a story event , not necessarily an anomaly) calculation mismatch (if sub-item fields exist)
- negative revenue / negative profit (flag, do not modify)
- missing year (gap detection)
- duplicate FY (same form type appears multiple times)
- unit change (cross-year unit mismatch)
- nil vs 0 distinction
- profit sign flip (as a story event , not necessarily an anomaly)
- calculation mismatch (if sub-item fields exist)
Have AI generate the first version of the anomaly functions. Then deliberately check :

- Does it conflate null and 0 ?
- Does it overwrite or exclude a negative-revenue value without keeping the original?
- Does it interpolate missing years?
- Does it mix up profitBeforeTax and profitAfterTax ?
These are the most common real AI failures in finance-data tasks. Check carefully and you will almost certainly find at least one. Keep the AI's original output and your correction — this is the most valuable material in ai-chats/ .

Deliverable: types.ts + anomalyRules.ts + an independent test per rule (not UI-dependent).

P0

- Implement pure calculation functions , fully decoupled from UI: Revenue growth rate — computed only when both years' revenue is valid and units are comparable; otherwise return null + reason. Profit margin — profit / revenue ; when revenue is 0 or null, return null + reason. Profit/loss state transition — profitPrev > 0 && profitCurr < 0 → turned_loss .
- Revenue growth rate — computed only when both years' revenue is valid and units are comparable; otherwise return null + reason.
- Profit margin — profit / revenue ; when revenue is 0 or null, return null + reason.
- Profit/loss state transition — profitPrev > 0 && profitCurr < 0 → turned_loss .
- Story generation: do not use AI to generate free-text story. Use templates + data binding : Each observation is an object: { type, fiscalYear, metric, value, previousValue, message, traceableTo } . message is a deterministic template, e.g. "Revenue declined from ₹X Cr to ₹Y Cr (Z% change)" , where X/Y/Z all come from the calculation result. traceableTo points to the original field path; expandable in the UI.
- Each observation is an object: { type, fiscalYear, metric, value, previousValue, message, traceableTo } .
- message is a deterministic template, e.g. "Revenue declined from ₹X Cr to ₹Y Cr (Z% change)" , where X/Y/Z all come from the calculation result.
- traceableTo points to the original field path; expandable in the UI.
Ask AI to "write a company story" from your calculation functions and anomaly rules. Expected AI failures:

- It will generate plausible-sounding commentary with no traceable field ("the company faced market pressure", etc.).
- It may conflate "profit fell" with "revenue fell".
- It may still claim "revenue grew" in a year where revenue is missing.
Your correction: reject free generation; switch to templated observations, each carrying traceableTo . That decision itself demonstrates architectural judgement.

Deliverable: calculations.ts + storyBuilder.ts + unit tests (input fixture → expected observation array).

P1

Implement by information hierarchy, but build the mobile layout first, then expand to desktop — the brief explicitly marks "works as well on a phone as on a laptop", and desktop naturally has room for more content. Power BI's mobile-design guidance makes the same point: if a meaningful share of users is mobile, design mobile-first rather than the reverse.

Suggested structure:


```
<App>
  <CompanyHeader>      // name, CIN, reporting period, data-quality summary badge
  <ExecutiveSummary>   // 2–3 top observations, each expandable to trace
  <MetricsRow>         // key metric cards (revenue, PAT, margin) with state badge
  <TrendCharts>        // revenue & profit, dual-axis or separate; break on missing years
  <Timeline>           // yearly filing cards + anomaly badges
  <AnomalyPanel>       // expandable anomaly list: severity/field/handling
  <ExportBar>          // JSON download button + export feedback
</App>
```

#### Required interaction states (functionality + presentation marks)

- Loading — static import has no real async load, but if parsing/calculation is heavy, use requestIdleCallback or a simple parsing-state flag to show a skeleton.
- Empty — when the dataset is empty or all fields are missing, show a clear empty state; never show "0" or blank charts .
- Error — on JSON parse failure or schema mismatch, show a readable error and a statement that "the raw data was not modified".
- Export — the downloaded JSON contains { rawFilings: [...], normalized: [...], anomalies: [...], generatedAt } , with the raw section byte-identical to the input .
P1 — This is what separates your product from a normal dashboard.

Each anomaly card should show:

- Severity (high / medium / low)
- Fiscal year
- Field affected
- Original value (formatted for display, but clearly labelled "original value")
- Reason — a deterministic explanation of the triggered rule, not AI-generated
- Handling — excluded from trend / retained and flagged / normalized (with explanation)
- Impact on calculations — explicitly state "this value was excluded from the revenue growth calculation"
Implementation: <AnomalyCard> takes an Anomaly object; anomaly.ruleId maps to a human-readable explanation template. Do not call AI at render time to generate explanations.

P2

- Mobile — chart containers width: 100% , adaptive height; timeline becomes a vertical card flow (not horizontal); metric cards go from 3 columns to 1–2; anomaly panel becomes an accordion instead of multi-column expansion.
- Keyboard — every interactive element (chart tooltip trigger, accordion, export button) is Tab-reachable with a visible focus ring; charts carry an aria-label describing the trend.
- Contrast — Tailwind slate neutrals + one accent colour (blue or teal); ensure text/background contrast ≥ 4.5:1.
- Do not hide the anomaly panel or export button on mobile — these are core features, not desktop enhancements.
P1

Tests must actually be executed , and the output recorded in the README. Do not claim tests pass without running them.

Minimum test set:

- Pure calculations — fixtures covering: revenue normal / missing / zero / negative; profit positive / negative; unit mismatch; missing year. Assert the returned value and the state field.
- Anomaly rules — at least one positive and one negative case per rule.
- Export integrity — given a raw fixture, call the export function and assert rawFilings deep-equals the input.
- Render smoke test (if time allows) — Vitest + @testing-library/react, render <App /> with empty data / malformed data, assert it does not throw and shows the expected error/empty text.
If time is short: at least get the calculation and anomaly-rule tests passing and paste the output. UI tests can drop to P2.

P2

- Deploy — import the GitHub repo into Vercel, confirm build command ( vite build ) and output directory ( dist ), get the live URL, and open it on a phone once to confirm no overflow or broken interaction.
- README — follow the required structure, but do not copy a template. Prioritise: the data-pipeline order, the design rationale for each anomaly rule, calculation assumptions (especially revenue/margin behaviour when data is missing), and known limitations (e.g. "no cross-company comparison", "units are not auto-converted").
- ai-chats/ — preserve unedited chat exports. If you used Claude Code / Cursor, export the raw history; if you used web chat, export via a browser extension to .md . Do not ask AI to rewrite the chat. The actual mistakes you found (AI confusing PAT with PBT, AI interpolating missing years, AI generating untraceable commentary) are your strongest material.
~2 h 45 min, leaving 15 min buffer for deployment failure or test fixes. If you overrun, cut Phase 5 visual polish first — never cut Phase 1/2 data logic or Phase 4 traceability UI.

## 8. AI steering checkpoints (the 35-point lever)

Three deliberate checkpoints, set in Phase 0, Phase 1 and Phase 2. They rely on AI making a real mistake during execution. I cannot guarantee AI will make every one of the mistakes listed — but based on common failure modes in finance-data tasks, the probability that at least one checkpoint triggers is very high.

Actually inspect the AI output at each checkpoint. Do not fake an inspection and then invent a mistake — the brief explicitly forbids that. If the AI output happens to be correct under your inspection, that is also a valuable record: it shows you verified rather than blindly accepted. Keep the unedited conversation either way.

| Checkpoint | What to ask AI | Likely real failure to check for | Your correction |
| --- | --- | --- | --- |
| Phase 0 Field mapping | Map your actual schema to semantic fields (revenue, profit, assets, year, form type) | Confuses total_income with revenue, or profit_before_tax with profit after tax | Correct against the real data; record the uncertainty annotations |
| Phase 1 Anomaly rules | Write rule functions for the anomaly list | Treats null as 0 ; overwrites negative revenue instead of preserving it; interpolates missing years; mixes PBT/PAT | Enforce raw/normalized separation; three-state field model; no interpolation; explicit PAT/PBT split |
| Phase 2 Story generation | "Write a company story" from the calculations | Untraceable commentary; conflates profit drop with revenue drop; claims growth in a missing-data year | Reject free text; adopt templated observations with traceableTo |

## 9. Acceptance tests

Run these against the live deployed URL before submitting:

| # | Test | Pass criterion |
| --- | --- | --- |
| 1 | Public page loads without auth | Incognito window, no login prompt, content visible |
| 2 | Story understandable in 1 minute | A non-finance reader can say what happened to the company after one scroll |
| 3 | Financial trends correct | Chart values match the calculation test fixtures |
| 4 | Anomalies detected and explained | Every planted anomaly in the dataset appears with severity, reason and handling |
| 5 | Original data preserved | Exported rawFilings deep-equals the input dataset |
| 6 | JSON download works | Button downloads a valid JSON file with expected keys |
| 7 | Empty input handled | Empty dataset shows empty state, not "0" or blank charts |
| 8 | Invalid input handled | Malformed JSON shows readable error, no crash |
| 9 | Large dataset doesn't break | Loading a stress fixture (many years / many filings) stays responsive |
| 10 | Mobile and desktop layouts work | Tested at 360px, 768px, 1280px; no overflow; core features reachable |
| 11 | Tests actually executed | Test output pasted in README; failures fixed |
| 12 | GitHub repo public | Repo opens in incognito without login |
| 13 | README complete | All required sections present |
| 14 | AI chats exported | ai-chats/ contains unedited .md files showing your own messages in full |
| 15 | Demo video recorded | ~5 min, camera on, shows the live app and one end-to-end trace |

## 10. Decisions you must confirm before Phase 1

These are my recommendations based on research, but the final call depends on your actual data and judgement:

| # | Decision | My recommendation | Why it matters |
| --- | --- | --- | --- |
| 1 | What is the dataset's actual schema? | Confirm before writing types | The FinancialYearRecord type in this report is a suggested structure, not a drop-in type. Field mapping and anomaly rules depend entirely on the real schema. |
| 2 | Accept pure front-end, zero-backend architecture? | Yes | Static single-company data, public no-login deploy, 3-hour budget → a backend is a net cost. Re-evaluate only if the dataset implies arbitrary user uploads. |
| 3 | AI steering material strategy | Use the three checkpoints in Section 8 | The checkpoints depend on AI actually making mistakes during execution. You must genuinely inspect — never fabricate a mistake. If AI is correct, record that verification. |

FileSure take-home — research report & phased plan. Prepared from public sources: FileSure product pages, MCA XBRL filing requirements (Schedule III, calculation linkbase, xsi:nil semantics), Indian company-data competitor landscape (Tofler, InstaFinancials, Zauba Corp, MCA Signals, screener.in ecosystem), and the front-end tooling ecosystem (Vite, React, TypeScript, Recharts, Tailwind, Vercel/Netlify/GitHub Pages).

No dataset, environment or existing code was inspected for this report. All implementation specifics are recommendations or decision points — confirm them before Phase 1.
