# Architecture (Architect / Security)

Static site, no backend: Vite + React + TypeScript + Tailwind + Recharts + Vitest.

```
filings.json / user's file
  → parse     (size limit, valid JSON, has a filings array)
  → validate  (per record; bad ones listed, good ones kept)
  → normalise (date, FY, unit → lakh; raw value kept)
  → resolve   (duplicates, revisions) → issues[]
  → story     (yearly rows, changes, template sentences with filing IDs)
  → React UI  (display only)
```
```
src/logic/{types,parse,normalise,issues,story}.ts
src/components/{Summary,Charts,Timeline,Issues,LoadData,RawList}.tsx
src/data/filings.json   (never edited)
```
## Rules
- `null` is not 0. Unknown stays unknown.
- Every issue: `{id, severity, fy, filingIds, message, handling}`.
- No AI-written text at runtime; sentences come from templates.
- The S1239 correction must come from a **general rule**, not `if id === 'S1239'`. Suggested: if revenue is more than 20× smaller than both neighbouring account years, and another unit would fit between them, flag it and use that unit. The 20 is a judgement; be able to say why, and when it could be wrong (a real collapse that recovers).
- "Revised" wins over the original for the same FY; identical records count once; two different records with no "Revised" note → flag the conflict.
- Security: no `dangerouslySetInnerHTML`; cap input (e.g. 1 MB); nothing leaves the browser.

## Decisions to mention in the video
No backend (nothing to store). Templates over AI text (traceable). Correct the unit but show the original (a silent fix hides the problem; no fix makes a false 99% crash).
