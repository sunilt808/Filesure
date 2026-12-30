# Requirements (Product Manager / Business Analyst)

User: a business owner (also CA, lawyer) who gives it one minute, no instructions.

| Brief asks | We build | Done when |
|---|---|---|
| What happened year by year | Timeline FY 2016-17 to 2024-25, events and accounts together | All 9 years visible, incl. the missing one |
| Revenue and profit change | Two charts + small table | Numbers match expected_values.json |
| Find hidden problems, say how handled | "What's wrong in the data" section + marks on the affected year | Each issue: what, why it matters, what we did, filing ID |
| Phone = laptop | Mobile-first | 360px: no sideways scroll |
| Empty / wrong / very long input | "Try your own filings" (file or paste) | Clear message, no crash, long list stays usable |

Rubric: AI steering 35, architecture 20, functionality 20, presentation 15, design 10.

**Not asked:** backend, login, database, JSON download, PDF, AI features inside the page.

## Where your research reports are wrong or overreach
- ChatGPT report: assumes 3 years of data and no dataset. The data covers 9 financial years.
- Several reports: balance sheet, cash flow and expense checks. The data has none of these, only revenue and profit.
- "Flag any revenue change over 50%": would flag most of this company's real growth.
- DeepSeek report: "do not auto-convert unit mismatches". Units are declared, so you must convert or the chart is meaningless.
- JSON export is treated as required. The brief does not ask for it.
- Report claims about FileSure's internals are guesses.
