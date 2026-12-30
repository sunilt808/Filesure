# FileSure — Merged 3-Phase Fix & Improvement Plan

Merged on 30 Dec 2026 (~21:20 IST) from:
1. Your original `tmp/improvements-plan.md` (8 enhancements — backup kept at `tmp/improvements-plan.v1-backup.md`).
2. Multi-role QA review of this codebase (logic probes on `qa-probe.cjs` + live Chrome tests at desktop/360/320px + brief check against `tmp/project-reqs`).

**This file is the master roadmap.** Execute the three self-contained phase files in order:
- **`tmp/phase-1-core-fixes.md`** — Correctness, mobile/input robustness, regression tests, first production deploy.
- **`tmp/phase-2-features.md`** — Your UX & domain features (`U1`, `U2`, `U4`, `U5`, `U6`, `U7`) built on the fixed core.
- **`tmp/phase-3-polish-submit.md`** — Scale/performance, Print/PDF (`U3`), lazy charts (`U8`), AI-chat evidence, video & submission.

> Note: `tmp/` is gitignored. All four files stay local and will NOT be committed to GitHub (useful so public repo only contains clean deliverables). Copy them elsewhere only if you intentionally want them pushed.

---

## 1. Deadline & Time Budget

- Brief: `careers.filesure.in/project/send` ("Send your work") by **Thursday, 31 December 2026, 11:59 PM IST**.
- Weights (`tmp/project-reqs`): AI steering **35**, system architecture **20**, functionality **20**, presentation **15**, design **10**.
- Time remaining at plan creation: **~26.5 hours**.
- **Hard schedule:**
  - Tonight (30 Dec, remaining ~2.5–3h): finish **Phase 1** coding + tests, deploy Phase 1 to Vercel production (`main`), and complete as much of your manual `ai-chats` `.md` exports as possible.
  - Tomorrow morning/afternoon (31 Dec): **Phase 2** features, then **Phase 3** polish + `ai-chats` finalization.
  - **18:00 IST, 31 Dec — HARD FEATURE FREEZE.** Whatever is green on `main` is what ships. After 18:00 no new features: only bugfixes blocking the demo, evidence checks, video, README links, and submission.
  - **21:00 IST, 31 Dec — target submission time** (3 hours buffer before 11:59 PM IST).

---

## 2. Current Git / Branch State

- `main` and `improvements` both point to commit `2b1e022` (`chore: baseline working FileSure company story with QA fixes and UI polish`). Working tree clean.
- **No Git remote configured yet** (`git remote -v` empty). `gh` CLI is installed and authenticated as `sunilt808`. `vercel` CLI not installed globally (use `npx vercel`).
- Git global `user.email` is currently `suniltsuni50@gmail.com` — optional: set a GitHub noreply email on the repo (`git config user.email "..."`) for new commits only; do NOT rewrite/rebase history casually.
- `vercel.json` is already valid (`npm run build`, output `dist`).

**Branch workflow for all 3 phases:**
1. Do work on `improvements` (never commit untested code directly to `main` so `main` stays a working fallback for your demo / live coding round).
2. Pass that phase's verification gate locally (`npm test`, `npm run typecheck`, `npm run lint`, `npm run build` + browser checks).
3. Merge into `main` (`git switch main`, `git merge --no-ff improvements -m "..."`, `git push`), switch back to `improvements` (`git switch improvements`) for next phase. Once Vercel is connected to `main`, every merge auto-deploys production.

---

## 3. Why Order Matters — Cross Dependencies (Your Features vs. QA Bugs)

Your enhancements are good ideas, but several of them sit directly on top of buggy foundations. Fixing the foundation first prevents building polished UI on wrong numbers:

| Dependency | Why it matters |
| --- | --- |
| `Q-H3`/`Q-H4` (`uid` identity & unique issue IDs) **before `U1`, `U2`, `U6`** | Today unit corrections and `issue.id`s collide when two filings share an `id` (`DUP` reproduces duplicate DOM `id` and React duplicate-key errors). `U1` filter keys, `U6` badge anchors, and `U2` as-filed values all inherit those collisions. |
| `Q-H6` (loan matching fix) + shared `pairLoans()` **before `U5` (Loan status summary)** | Today `sameLender` only lowercases raw lender text (no `.trim()`, no amount check), so two *different* HDFC loans create a false high-priority date conflict. If `U5` pairs by lender alone, it will also label separate loans `Repaid`/`Date conflict — verify`. |
| `Q-H7` central `classifyForm` / `formKind` **before `U5` and `U6`** | Current code matches `form.toLowerCase().includes('account')` and `/loan/i`. Real MCA codes (`AOC-4`, `MGT-7`, `CHG-1`, `CHG-4`) are missed: `AOC-4` with revenue currently makes summary say "There are no accounts in this file". `U6` filters and `U5` statuses must use one canonical `formKind`. |
| `Q-M1` / `Q-M2` (upload error + `filings` shape handling) **before `U7` (Drag-and-drop + presets)** | Today dropping/uploading a valid file after a bad paste still shows the old error banner and leaves stale `input[type=file]` value. Drag-and-drop would inherit both bugs. |
| `Q-H2` / `Q-M3` (summary truth & counts) **before `U4` (Capital strip)** | Today custom companies are labeled `"Made-up company and figures"`, 1-year spans say `"FY X to FY X (1 financial years)"`, and `Summary` counts overlap. `U4` adds more summary sections — fix summary copy once first. |
| `Q-M6` (`ChartFootnotes` filtered to `visible`) + `Q-L1` (`HatchDefs` unique IDs) **before `U2` (As-filed toggle)** | Footnotes currently name out-of-window FYs (`FY-1`) and misround numbers; toggling As-filed on charts makes those mismatches more visible unless fixed first. |
| `U1` / `U6` filters (conditional rendering) **before `U3` (Print / Save as PDF)** | If `U1`/`U6` unmount filtered-out cards, printing to PDF while a filter is active silently drops hidden issues from a client brief. Phase 3 specifies print-safe rendering. |
| `U8` (lazy `Charts`) **before `U3` (Print)** — or guard together | If Print PDF is used while the lazy chart is still in `Suspense` fallback, the PDF prints a placeholder box. Phase 3 puts `U3` and `U8` together with a shared readiness guard. |

---

## 4. Complete Traceability Matrix (Nothing Dropped)

### Your 8 original improvements → placement

| ID | Original # & Feature | Phase | Item ID | Prerequisites in Phase 1 |
| --- | --- | --- | --- | --- |
| `U1` | #1 Severity filter chips (`All`/`High priority`/`Check`/`Note`) on `Issues.tsx` | Phase 2 | `P2.3` | `Q-H4` unique `issue.id`, `Q-H2` count/severity consistency |
| `U2` | #2 `"As-filed vs. Corrected"` toggle on Charts (`Charts.tsx`) | Phase 2 | `P2.4` | `Q-H3` uid-keyed corrections, `Q-M6` footnote window fix, `Q-L1` `HatchDefs` unique IDs |
| `U3` | #3 Print / Save as PDF ("Client Brief") (`index.css`, `Summary.tsx`) | Phase 3 | `P3.3` | `U1`/`U6` (print filter override), `U8` chart readiness guard |
| `U4` | #4 Capital & Ownership strip (`story.ts`, `Summary.tsx`) | Phase 2 | `P2.2` | `Q-M3` custom-company summary labels, `formKind` |
| `U5` | #5 Loan / Charge status summary (`story.ts` / `loans.ts`) | Phase 2 | `P2.1` | `Q-H6` + shared `src/logic/loans.ts` `pairLoans()` from Phase 1 |
| `U6` | #6 Timeline category filter (`Timeline.tsx`) | Phase 2 | `P2.5` | `formKind` from `Q-H7`, `Q-H4` unique keys |
| `U7` | #7 Drag-and-drop JSON + sample presets (`LoadData.tsx`) | Phase 2 | `P2.6` | `Q-M1` file error/input reset, `Q-M2` input shape handling |
| `U8` | #8 Lazy-load `Charts` (`App.tsx`) | Phase 3 | `P3.4` | Phase 1 `Charts.tsx` fixes merged |

### All verified QA & submission findings → placement

| QA ID | Finding (summary) | Severity | Phase / Item |
| --- | --- | --- | --- |
| `Q-P0-GIT` | Git has no remote; `README.md` has placeholder live link & screenshot | Blocker | P1.10 (user+agent) / P3.9 final |
| `Q-P0-MD` | Missing full `.md` chat exports (`ai-chats/README.md` falsely marks several exported; `01-build-prompt.md` not actually in `02-opencode-build-session.md`) | Blocker | P3.6 (user exports, start in parallel tonight) |
| `Q-P0-LINKS` | ChatGPT share link shows `"Unable to load app preview"` (Deep Research connector failure, no report text); Perplexity URL is internal `/session/` not public share; DeepSeek/Claude unverified signed out | Blocker | P3.6 (user) |
| `Q-P0-VIDEO` | 5–10 min camera-on video missing | Blocker | P3.8 (user) |
| `Q-H1` | Unit outlier loop `i=1..len-2` misses first/latest year & upward slips; skips ≤0 neighbours → `1.5` L yields `−98.9%` fake drop, no warning | High | P3.2 (`H1` v2); interim guard note in P1.5 |
| `Q-H2` | Summary overlap/double-count (`1 missing + 1 unit + 3 high` under `"9 things"`), `"2 years' units look wrong and was corrected"`, unplaced severity mismatch (`2 things` / `0 high priority` vs red High card), `"0 data notes below."` | High | P1.5 |
| `Q-H3` | `corrections.set(candidate.id)` + `corrections.get(filing.id)` bleed correction to every row sharing that `id` | High | P1.1 |
| `Q-H4` | Duplicate `issue.id` (`validation-DUP-2020-21`, `duplicate-*`, `loan-conflict-*`) → duplicate React keys, duplicate DOM IDs, broken `#issue-...` links | High | P1.1 |
| `Q-H5` | `/revised/i` matches `"not revised"`; 2 `"Revised"` notes print false `"with no 'Revised' note."`; revision card numbers pre-outlier-fix vs table post-fix; `<₹0.05 L` prints `₹0.0 L` | High | P1.5 |
| `Q-H6` | Loan conflict: `sameLender` no trim/amount → false High on separate same-bank loans; trailing-space lender missed; ₹1,00,000 prints `₹0.0 crore`; N×M pairs | High | P1.6 (`src/logic/loans.ts` shared `pairLoans`) |
| `Q-H7` | Accounts without `financial_year` mapped to filing FY instead of accounts FY; `"2020-2021"` rejected; bad `filed` record still plotted as revenue (`BADF` ₹10.0 L) while handling says figures left blank; `AOC-4`/`MGT-7`/`CHG-*` codes unrecognized | High | P1.4 (`formKind` + FY fix + invalid rule) |
| `Q-H8` | Mobile 360px chart X-axis labels overlap on ≤12-year series (8 overlapping pairs; up to 10px overlap) and >12yr `preserveStartEnd` shows 15 crowded ticks | High | P1.8 |
| `Q-M1` | Paste error stays visible after valid file upload (`error ?? fileError`); file `<input>` value not cleared on error so re-picking same file won't fire `change` | Medium | P1.2 |
| `Q-M2` | `{}`, `{"filing":[...]}`, whitespace all say `"No filings found"` with 2 `"Back to the sample"` buttons and no nav; bare non-empty array rejected | Medium | P1.2 |
| `Q-M3` | `"Made-up company"` label on real uploads; `"FY X to FY X (1 financial years)"`; +20% growth called `"Growth was uneven: ... jumped"`; `"0 data notes below."`; part-year `+423.9%` note missing on jump/table/timeline; null revenue `"reached —"` | Medium | P1.5 (copy) + P3.5 (minor copy leftovers) |
| `Q-M4` | Long unbroken IDs/lender/unit strings cause page `scrollWidth` 4022px at 360px viewport (page pans sideways) | Medium | P1.7 |
| `Q-M5` | 5,000 records (366 KB) take **2,459 ms** render, **32,807** DOM nodes, 2,500 `<li>` mounted inside *closed* `<details>`, unbounded ID paragraph of 24,516 chars, 492k px page height | Medium | P3.1 |
| `Q-M6` | >15yr chart hides FYs 1–5 from table silently (`caption` `"The numbers in a table"`); `ChartFootnotes` names out-of-window `FY-1` and rounds `1.15→1.2`; `showAll` not reset on new `story` | Medium | P1.8 |
| `Q-L1` | Duplicate SVG IDs `hatch-accent`, `hatch-loss` rendered twice via `HatchDefs` inside both charts | Low | P1.8 (`idPrefix` prop — safe per-SVG IDs) |
| `Q-L2` | Tap targets below 44px (nav links 16px tall, nav Download 36px, `sm:` timeline badges 32px) contradicting README line 71 | Low | P1.8 (nav), P3.5 (remaining `sm:` / README) |
| `Q-L3` | Recharts `<svg>` without `role="img"`/label; `<th>` without `scope="col"` | Low | P3.5 |
| `Q-L4` | External Google Fonts dependency + no favicon `<link rel="icon">` | Low | P3.5 |
| `Q-L5` | `fyRange` `<200` guard + unconditional `last` gives 201 rows ending `'1999-00'`, `'2024-25'`; 223 separate `missing-accounts-*` High issues on huge spans | Low | P3.1 |
| `Q-L6` | Build warning: single JS chunk 590.62 kB (170.11 kB gzip) | Low | P3.4 (solved by `U8` lazy charts) |
| `Q-A11Y` | Weak XSS test at `logic.test.ts:222–228` (only string passthrough in Node, despite name implying DOM safety) | Medium (test gap) | P3.5 (add React DOM XSS test) |
| `Q-ARCH` | Live-round readiness: pre-formatted strings in `issues`/`story`, scattered form matching, magic numbers spread out, `package.json` missing `engines.node` | Medium | P1.4/P1.6 (`formKind` + `loans.ts` centralization) + P3.5 (`engines.node`, constants) |

---

## 5. Global Execution Guardrails (Read Before Running Any Phase)

Give these rules to any AI coding agent executing a phase file:

1. **Scope discipline:** Edit ONLY the files listed in the current phase item (plus their tests and `types.ts` where a type change is required). Do not refactor unrelated files or redesign visual style — the existing design passes contrast checks (5.22–16.4:1) and looks clean. Do NOT touch `src/data/filings.json` or `src/data/expected_values.json`.
2. **Sample integrity:** The default sample must keep matching `src/data/expected_values.json` and all existing unit tests unless a phase explicitly says a behavior change requires updating a test's expectation. Document any changed test expectation in the commit message.
3. **Windows PowerShell environment:**
   - **Never use `&&`** (PowerShell 5.1 fails to parse it). Run commands sequentially:
     ```powershell
     npm test
     npm run typecheck
     npm run lint
     npm run build
     ```
   - Do not use inline `python -c` with nested quotes — write a `.py` script file if you need Python and run `python -X utf8 script.py`.
   - Never redirect JSON output with PowerShell `>` (writes UTF-16LE and breaks JSON tools).
4. **Dev server / ports:** A user-owned Vite dev server is running on port **5173 (PID 31124, IPv6 `localhost`) — do NOT kill or restart it.** For testing a production build, run `npx vite preview --port 4173 --host 127.0.0.1` and test `http://127.0.0.1:4173/`, then stop only that preview process.
5. **Browser testing gotchas (if using `agent-browser` or Playwright):**
   - React 18 commits updates in microtasks: after setting textarea values via native setter + `input` event, `await` ~80ms before clicking a submit button, and `await` ~150–220ms after click or after `"Back to the sample"` before reading DOM.
   - `html { scroll-behavior: smooth }` delays `scrollIntoView`: set `document.documentElement.style.scrollBehavior = 'auto'` before measuring `getBoundingClientRect()`.
   - Avoid `--full` screenshots to judge Recharts bar colors/positions — full-page screenshot resizes the viewport width and re-triggers bar entrance animations.
6. **AI steering & evidence honesty (`ai-chats/` — 35 points weight):**
   - **NEVER fabricate, synthesize, or "clean up" chat transcripts** into fake exports. Brief requires real, unedited `.md` exports in `ai-chats/`. Only the user can export `.md` files from browser AI tools (Gemini, ChatGPT, Perplexity, Claude, DeepSeek).
   - If an AI coding agent does work during these phases, export that real session (or share link + `.md` export) and add it honestly to `ai-chats/README.md` — strong AI steering evidence comes from real iterative prompting and QA-driven fixes, which these 3 phase files provide.
   - Before pushing a public GitHub repo, check `ai-chats/` files for API keys, tokens, cookies, passwords, or sensitive personal data.
7. **Commit per phase (or per coherent work package):** concise messages matching repo style (`fix: ...`, `feat: ...`, `test: ...`). Never commit secrets. Do not push or merge to `main` until that phase's gate passes.

---

## 6. How to Execute Each Phase with an AI Agent

Paste this prompt into a fresh coding session for each phase (one phase at a time, after checking that phase's gate yourself):

- **Start Phase 1:**
  > Read `tmp/phase-1-core-fixes.md` and its "Global Execution Guardrails" (also in `tmp/improvements-plan.md` section 5). Implement all Phase 1 items `P1.1`–`P1.9` on branch `improvements`, with regression unit tests for each fixed bug. Do not implement Phase 2 or Phase 3 items. Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` (separate commands, never `&&` in PowerShell) and verify all pass. Report exactly what changed, what tests were added, and any acceptance check you could not run. Do not commit or merge to `main` until I review.
- **Start Phase 2** (only after Phase 1 gate passes and is merged to `main`):
  > Read `tmp/phase-2-features.md` and `tmp/improvements-plan.md` section 5 guardrails. Phase 1 is complete on `improvements` (merged to `main`). Implement `P2.1`–`P2.6` on `improvements` with unit tests for new logic and component tests where applicable. Keep all items accessible on 360px and 1280px. Run all checks and report results. Do not start Phase 3 items. Do not commit or merge to `main` until I review.
- **Start Phase 3** (only after Phase 2 gate passes and is merged to `main`):
  > Read `tmp/phase-3-polish-submit.md` and `tmp/improvements-plan.md` section 5 guardrails. Implement code items `P3.1`–`P3.5` on `improvements` with tests. `P3.6`–`P3.9` are human-only evidence/video/submission tasks — prepare checklists and verify files I place in `ai-chats/`, but NEVER invent or fabricate chat transcripts. Run all checks including a production build test on port 4173 (never touch PID 31124 on port 5173). Report results. Do not commit or merge to `main` until I review.
