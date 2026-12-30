# Phases

For each AI request, write it **in your own words**. Give: goal, the relevant data, rules, and how you will check it. Ask for a plan first, then code. Commit after each phase.

| # | Time | Role | Work | Exit gate |
|---|---|---|---|---|
|0|20m|DevOps|Public repo, Vite + React + TS + Tailwind, `ai-chats/`, deploy an empty page|Live URL opens in incognito|
|1|20m|Analyst|Read all 19 records by hand, write your own problem list **before** opening 02, then compare|You can explain each problem|
|2|45m|Data/Backend logic|types, parse, normalise, issues, story + tests|Tests match expected_values.json|
|3|45m|Frontend + Design|Summary, charts, timeline, issues, mobile first|Story readable in 1 minute on phone|
|4|25m|Frontend|Load own file, empty/wrong/long states, raw list|All cases in 06 pass|
|5|20m|QA|Run tests, real phone, keyboard, fix bugs|06 checklist done|
|6|separate|Writer|README, chat export, video, submit|07 checklist done|

## What your AI request should cover
- P0: stack, static deploy, no backend.
- P1: paste the JSON and ask it to list data problems; compare with your list.
- P2: unit conversion, duplicate and revision rules, missing year, null ≠ 0, general unit-outlier rule, a test per rule.
- P3: the order in 04, 360px first, no calculations inside components.
- P4: list the bad inputs and the expected message for each.
- P5: "find ways this page could show a wrong number that looks right".

## Watch for (check, don't assume it happens)
Margin used as proof of the unit · FY21-22 change computed as year on year · both S1166 and S1171 counted · S1081 counted twice · `new Date("29/10/2019")` failing · missing year drawn as 0 · S1239 hard-coded by ID · tests that copy the code's own formula.
