# AI Chats & Steering Evidence

All AI prompts, research reports, planning artifacts, steering specs, and conversation exports for **FileSure — Company Story**, organized chronologically across three stages.

## Folder Structure

```text
ai-chats/
├── README.md                                  # This index & AI steering summary
├── 01-research/                               # Stage 1: Domain & competitor research
│   ├── 01-initial-research-prompt.md
│   ├── 02-research-and-execution-prompt.md
│   └── reports/
│       ├── 01-deepseek-research-report.md
│       ├── 02-perplexity-research-report.pdf
│       ├── 03-chatgpt-research-report.pdf
│       └── 04-gemini-research-and-plan.pdf
├── 02-build/                                  # Stage 2: Architecture, plan & implementation
│   ├── 00-planning-prompt.md
│   ├── 01-build-prompt.md
│   ├── 02-opencode-build-session.md           # Full verbatim OpenCode export
│   ├── 02-opencode-build-session.json         # Raw OpenCode session JSON
│   ├── plan/                                  # Claude architecture & data-audit plan
│   └── phase-specs/                           # 3-phase steering specs (P1–P3)
│       ├── 00-improvements-plan.md
│       ├── 01-phase-1-core-fixes.md
│       ├── 02-phase-2-features.md
│       └── 03-phase-3-polish-submit.md
└── 03-qa/                                     # Stage 3: QA, 7-role review & fixes
    ├── 01-qa-prompt.md
    ├── Resultqa.md                            # 3-phase execution & gate prompt
    ├── Review and audit.md                    # 7-role review & audit report
    └── 03-interactive-ux-and-audit-fixes-prompts.md  # Post-audit & interactive UX prompts
```

## AI Tools Used by Stage

- **Research & Data Gathering:** Perplexity, DeepSeek, ChatGPT, and Gemini
- **Planning & Architecture:** Claude
- **Implementation (Build):** OpenCode & Gemini
- **QA Testing, 7-Role Review & Fixes:** Gemini & OpenCode

## Chronological Index

| Date | Stage | Tool(s) | File / Link | Purpose | Status |
|---|---|---|---|---|---|
| **29 Dec 2026** | **1. Research** | Perplexity, DeepSeek, ChatGPT, Gemini | [01-initial-research-prompt.md](./01-research/01-initial-research-prompt.md) | Initial research prompt comparing financial intelligence platforms (Tofler, Zauba, Tracxn) and audit gaps | Prompt saved *(add full chat export)* |
| **29 Dec 2026** | **1. Research** | Perplexity, DeepSeek, ChatGPT, Gemini | [02-research-and-execution-prompt.md](./01-research/02-research-and-execution-prompt.md) | Research-driven engineering & phase-by-phase execution prompt | Prompt saved *(add full chat export)* |
| **29 Dec 2026** | **1. Research** | DeepSeek, Perplexity, ChatGPT, Gemini | [01-deepseek-research-report.md](./01-research/reports/01-deepseek-research-report.md) · [Perplexity PDF](./01-research/reports/02-perplexity-research-report.pdf) · [ChatGPT PDF](./01-research/reports/03-chatgpt-research-report.pdf) · [Gemini PDF](./01-research/reports/04-gemini-research-and-plan.pdf) | Reference research reports | Saved |
| **29 Dec 2026** | **1. Research (Share Links)** | DeepSeek, ChatGPT, Perplexity | [DeepSeek](https://chat.deepseek.com/share/cap2jha2nlgj3qbxzf) · [ChatGPT](https://chatgpt.com/share/6b351b8e-9a3c-83e8-b011-de2a39729f2f) · [Perplexity](https://www.perplexity.ai/session/67dab3c7-d86a-453f-8bd0-959330fd87e0) | Research session links | Share links listed |
| **29 Dec 2026** | **2. Planning & Architecture** | Claude | [00-planning-prompt.md](./02-build/00-planning-prompt.md) · [plan/00_START_HERE.md](./02-build/plan/00_START_HERE.md) | Step-by-step planning, architecture, data audit & `expected_values.json` | [Claude Share Link](https://claude.ai/share/a9d71f95-117f-4c37-8eb5-d2a56ade13b4) · Plan extracted |
| **29–30 Dec 2026** | **2. Build** | OpenCode | [01-build-prompt.md](./02-build/01-build-prompt.md) · [02-opencode-build-session.md](./02-build/02-opencode-build-session.md) ([raw JSON](./02-build/02-opencode-build-session.json)) | Core implementation prompt and full verbatim OpenCode build export | Verbatim export saved |
| **30 Dec 2026** | **2. Steering Specs (P1–P3)** | OpenCode, Gemini | [00-improvements-plan.md](./02-build/phase-specs/00-improvements-plan.md) · [P1](./02-build/phase-specs/01-phase-1-core-fixes.md) · [P2](./02-build/phase-specs/02-phase-2-features.md) · [P3](./02-build/phase-specs/03-phase-3-polish-submit.md) | Phased fix & improvement specs with exact test and browser gates | Saved |
| **30–31 Dec 2026** | **3. QA, Review & Fixes** | Gemini, OpenCode | [01-qa-prompt.md](./03-qa/01-qa-prompt.md) · [Resultqa.md](./03-qa/Resultqa.md) · [Review and audit.md](./03-qa/Review%20and%20audit.md) · [03-interactive-ux-and-audit-fixes-prompts.md](./03-qa/03-interactive-ux-and-audit-fixes-prompts.md) | QA testing, 3-phase execution prompt, 7-role review, bug fixes (`FIX-01`–`FIX-13`), and 4-tab + `YearExplorer` UX upgrade | Saved |

## How AI Was Steered

1. **Research first:** Compared Indian corporate intelligence tools (Tofler, Zauba, Tracxn) and MCA filing conventions (`AOC-4`, `MGT-7`, `CHG-1`/`CHG-4`).
2. **Plan & audit before coding:** Audited `filings.json` into `expected_values.json` and separated pure domain logic (`src/logic/`) from display components (`src/components/`).
3. **Iterative QA & steering:** Ran independent browser + 7-role reviews, caught real issues (e.g., loan lender/partial matching, unit-outlier neighbour blame, Timeline print filtering, 5,000-record DOM bounds), and fixed them with regression tests.
4. **Interactive UX polish:** Steered the UI from a single static scroll into 4 focused tabs (`Overview`, `Financials`, `Timeline`, `Data checks`), added click-to-inspect `YearExplorer`, and made high-priority warnings jump directly to affected years with side-by-side **As filed** vs **Corrected** values.

> **Note on lost browser history:** If an earlier unauthenticated browser chat was lost when clearing browser history, keep only genuine prompts, planning files, and unedited exports here—never fabricate chat transcripts.
