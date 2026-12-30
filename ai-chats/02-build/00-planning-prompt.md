Before writing any code, help me break this FileSure take-home project into a clean, step-by-step plan.

First, audit the raw filings.json data carefully and list every data problem, ambiguity, and edge case you find—along with what is NOT an error (like real loss years or fast growth). Put exact expected yearly numbers (revenue, profit, margin, YoY change) in an expected_values.json so we can test against them later.

Then lay out:
- Clear requirements and edge-case rules (empty, bad JSON, >1 MB, missing fields)
- A simple client-side architecture (pure logic functions separate from React UI, no backend)
- Design & mobile-first layout guidelines for CAs and business owners
- Short, verifiable build phases, a QA checklist, and deployment/video notes

Keep each part in its own small markdown file so I can review and steer one phase at a time instead of jumping straight into code.