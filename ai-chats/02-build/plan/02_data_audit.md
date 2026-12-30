# Data audit (Data Engineer)

**Check every row yourself against filings.json before trusting this. It is what you will defend in the interview.**

19 records, 18 distinct IDs. Company: Tarangini Packaging Private Limited (made up).
FY = April to March. For records with `financial_year: null`, derive it from `filed`.
Show one unit: ₹ lakh in charts and table (100 lakh = 1 crore).

## Problems
| # | Problem | Handling | Confidence |
|---|---|---|---|
| 1 | Accounts use rupees, lakhs and crores | Convert to lakh using each filing's `unit` | Certain |
| 2 | S1239 (FY23-24) says lakhs: 8.91. Neighbours are ₹638 L and ₹1,124.6 L | Read as crores (₹891 L). Mark on chart and table, show "filed as ₹8.91 lakh" | Strong inference |
| 3 | S1081 appears twice with different date formats | Count once, keep both in raw list | Certain |
| 4 | Date `29/10/2019` is DD/MM/YYYY; others are ISO | Parse both; reject anything else visibly | Certain |
| 5 | No accounts for FY20-21 | Gap, no estimate, no YoY for FY21-22 | Certain |
| 6 | FY21-22 filed twice: S1166 402.9/31.5, revised S1171 412.9/29.8 | Use revised, show the change (+10 L revenue, −1.7 L profit) | Certain |
| 7 | S1190 loan repaid dated 2019-06-30, before the loan was registered (S1102, 2020-01-20) | Keep date as filed, flag it; do not claim when it was repaid | Certain conflict. A 2023 typo is only a guess from its ID position |
| 8 | Records not in date/ID order | Sort by parsed date | Certain |
| 9 | Annual returns only for FY16-17, 17-18, 22-23 | Mention as "not in this file", low severity. It may just be a trimmed sample | Weak |

Trap: profit margin **cannot** prove #2. Changing the unit of both revenue and profit leaves margin unchanged (8.64% either way). Use the size of revenue against neighbouring years.

Not problems (show as story, do not flag): losses in FY16-17 and FY19-20, fast growth, late-looking FY19-20 filing (Jan 2021), director change on one day.
FY16-17 is a part year (incorporated July 2016), so the +423.9% jump needs that note.

## Computed figures (see expected_values.json)
| FY | Revenue ₹L | Profit ₹L | Margin | Revenue change |
|---|---|---|---|---|
|16-17|18.4|−3.1|−16.85%|first year|
|17-18|96.4|4.1|4.25%|+423.9%|
|18-19|214.7|18.2|8.48%|+122.7%|
|19-20|198.3|−22.6|−11.40%|−7.6%|
|20-21|no accounts| | | |
|21-22|412.9|29.8|7.22%|not comparable (about 2.08× FY19-20)|
|22-23|638.0|54.0|8.46%|+54.5%|
|23-24|891.0*|77.0*|8.64%|+39.7%*|
|24-25|1124.6|102.3|9.10%|+26.2%*|

\* depends on the unit correction.

## Events
Jul 2016 incorporated (Meera Joshi, Arvind Rao; capital ₹1 lakh) · Feb 2019 15,000 shares for ₹45 lakh (₹300 each) · Jan 2020 loan ₹1.2 crore, Sample Bank · Dec 2020 Arvind Rao out, Farah Khan in · shareholders 2 → 2 → 5 · loan repaid (date in doubt).
