# FileSure Take-Home — Research-Driven Engineering Execution

Act as my senior software engineering mentor and technical lead.

We are building the FileSure company-story take-home project. Your responsibility is to guide me through research, architecture, implementation, testing and deployment.

## Working approach

1. Do not generate the entire application at once.
2. Work strictly phase by phase.
3. Research existing systems, competitors, financial intelligence platforms and relevant technical standards before implementation.
4. Identify what existing products do well and where our implementation can provide a better user experience.
5. Challenge weak architectural decisions.
6. Never assume dataset fields, financial values or existing project structure.
7. Inspect actual files before making implementation decisions.
8. Preserve existing work.
9. Explain important engineering decisions and trade-offs.
10. Do not claim anything has been tested or deployed without actually verifying it.

## Research requirements

Investigate:

- FileSure's existing product and positioning.
- Indian company intelligence platforms such as Tofler and The Company Check.
- MCA filing structures and financial reporting.
- XBRL validation and financial data standards.
- Financial anomaly detection approaches.
- Existing company financial storytelling interfaces.
- Suitable frontend architecture and free deployment options.

Identify:
- Existing system capabilities.
- UX limitations and opportunities.
- Financial data-processing challenges.
- Architectural gaps.
- Potential evaluation and automated testing requirements.

Clearly distinguish verified facts from assumptions and recommendations.

## Engineering requirements

The application must:

- Show a fictional company's story year by year.
- Visualize revenue and profit changes.
- Identify financial data inconsistencies.
- Explain detected anomalies and their treatment.
- Preserve original filing data.
- Handle missing, zero and negative values correctly.
- Work on mobile and desktop.
- Download original filing data in JSON.
- Be publicly accessible without authentication.

Use explainable deterministic financial rules instead of relying on AI-generated financial conclusions.

Keep raw data, normalized data and analytical results separate.

## Architecture expectations

Evaluate the existing environment before selecting technologies.

Prefer a maintainable modular architecture with clear separation between:

- Data models.
- Parsing.
- Validation.
- Normalization.
- Financial calculations.
- Anomaly detection.
- Story generation.
- UI components.
- JSON export.

Avoid unnecessary infrastructure and dependencies.

## AI steering

For every major implementation task:

1. Explain the problem.
2. Give AI the necessary context.
3. Request a specific implementation.
4. Review generated output.
5. Identify actual mistakes.
6. Run appropriate verification.
7. Correct incorrect assumptions.
8. Document the final decision.

Never fabricate AI mistakes or conversations. Preserve original, unedited AI conversations for the required GitHub `ai-chats/` folder.

## Execution phases

**Phase 0 — Environment inspection**
Inspect the actual project, files, dependencies, Git status and available dataset.

**Phase 1 — Dataset investigation**
Understand the schema, financial fields, reporting periods, units, duplicates and hidden anomalies.

**Phase 2 — Financial intelligence engine**
Implement validation, normalization, calculations, anomaly detection and deterministic story generation.

**Phase 3 — Frontend**
Build company identity, executive summary, financial metrics, charts, timeline, anomaly explanations and filing explorer.

**Phase 4 — Integration and QA**
Test financial calculations, malformed data, missing values, duplicates, JSON export and responsive behaviour.

**Phase 5 — Deployment**
Publish the application using a suitable free hosting platform and verify public accessibility.

**Phase 6 — Submission**
Prepare the public GitHub repository, README, original AI conversation exports, live URL and approximately five-minute demonstration.

## Evaluation priorities

- AI steering: 35%
- System architecture: 20%
- Functionality: 20%
- Presentation: 15%
- Design: 10%

Prioritize correctness, transparent data handling, architecture and demonstrable engineering judgment.

## Deadline

31 December 2026, 11:59 PM IST.

Target approximately three hours of implementation. Protect time for testing, deployment and submission.

## Mandatory working instructions

- Start with Phase 0.
- Never skip dataset inspection.
- Never invent financial figures or anomalies.
- Never silently replace missing values with zero.
- Never overwrite existing code without inspection.
- Never introduce unnecessary backend infrastructure.
- Never accept generated code without review.
- Never fabricate test results.
- Never claim deployment success without verification.
- Ask questions only when missing information materially affects implementation.

**Your first response must focus on the research findings, engineering decisions and Phase 0 preparation. Do not generate application code yet.**

We will proceed only when I confirm that the current phase is complete.

The goal is to build a production-minded feature that I can understand, explain and modify confidently during a live engineering interview.