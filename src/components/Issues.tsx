import type { InvalidRecord, Issue } from '../logic/types'
import { issueBadge } from '../logic/view'

interface IssuesProps {
  issues: Issue[]
  invalidRecords?: InvalidRecord[]
}

const severityText: Record<Issue['severity'], string> = {
  high: 'High priority',
  medium: 'Check',
  low: 'Note',
}

export function Issues({ issues, invalidRecords = [] }: IssuesProps) {
  return (
    <section id="issues" aria-labelledby="issues-heading" className="scroll-mt-20 space-y-4">
      <div>
        <h2 id="issues-heading" className="text-lg font-semibold">
          What&apos;s wrong in the data
        </h2>
        <p className="text-sm text-muted">
          Each item says what we found, why it matters, what we did, and which filings it came from.
        </p>
      </div>

      {invalidRecords.length > 0 && (
        <div className="rounded-2xl border border-loss/40 bg-lossSoft p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-[28px] items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-loss">
              High priority
            </span>
            <span className="text-xs font-medium text-loss">Unplaced records</span>
          </div>
          <p className="mt-2 min-w-0 text-base font-medium text-ink [overflow-wrap:anywhere]">
            {invalidRecords.length} record{invalidRecords.length === 1 ? '' : 's'} could not be placed on the timeline ({invalidRecords.map((r) => r.id).join(', ')}).
          </p>
          <p className="mt-1 text-sm text-muted">
            Missing required fields (such as filing ID, valid date, or financial year). See &quot;All filings as filed&quot; below for details.
          </p>
        </div>
      )}

      {issues.length === 0 && invalidRecords.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white p-5 text-sm text-muted shadow-sm">
          No data problems flagged in this file.
        </p>
      ) : issues.length > 0 ? (
        <ol className="space-y-3">
          {issues.map((issue) => (
            <li
              key={issue.id}
              id={`issue-${issue.id}`}
              className="scroll-mt-20 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex min-h-[28px] items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    issue.severity === 'high'
                      ? 'bg-lossSoft text-loss'
                      : issue.severity === 'medium'
                        ? 'bg-accentSoft text-accent'
                        : 'bg-paper text-muted'
                  }`}
                >
                  {severityText[issue.severity]}
                </span>
                <span className="text-xs font-medium text-accent">{issueBadge(issue)}</span>
                {issue.fy && <span className="text-xs text-muted">FY {issue.fy}</span>}
              </div>
              <p className="mt-2 min-w-0 text-base font-medium [overflow-wrap:anywhere]">{issue.message}</p>
              <p className="mt-1 min-w-0 text-sm text-muted [overflow-wrap:anywhere]">{issue.handling}</p>
              {issue.filingIds.length > 0 && (
                <p className="mt-2 min-w-0 break-all text-xs text-muted">
                  Filings: {issue.filingIds.join(', ')}
                </p>
              )}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  )
}
