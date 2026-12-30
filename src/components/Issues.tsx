import type { InvalidRecord, Issue, YearRow } from '../logic/types'
import { formatLakhExact } from '../logic/format'
import {
  computeIssueCounts,
  filterIssues,
  issueBadge,
  pageCount,
  summarizeInvalidReasons,
  type IssueFilter,
} from '../logic/view'

export const ISSUES_PAGE_SIZE = 20
const MAX_INLINE_UNPLACED_IDS = 30
const MAX_INLINE_FILING_IDS = 15

interface IssuesProps {
  issues: Issue[]
  years?: YearRow[]
  invalidRecords?: InvalidRecord[]
  filter: IssueFilter
  onFilterChange: (filter: IssueFilter) => void
  page: number
  onPageChange: (page: number) => void
  revealedIssueId?: string | null
  onInspectYear?: (fy: string) => void
}

const severityText: Record<Issue['severity'], string> = {
  high: 'High priority',
  medium: 'Check',
  low: 'Note',
}

export function Issues({
  issues,
  years = [],
  invalidRecords = [],
  filter,
  onFilterChange,
  page,
  onPageChange,
  revealedIssueId = null,
  onInspectYear,
}: IssuesProps) {
  const yearByFy = new Map(years.map((y) => [y.fy, y]))
  const hasUnplaced = invalidRecords.length > 0
  const counts = computeIssueCounts(issues, invalidRecords)
  const allCount = counts.all
  const highCount = counts.high
  const checkCount = counts.check
  const noteCount = counts.note

  const visibleIssues = filterIssues(issues, filter)
  const pages = pageCount(visibleIssues.length, ISSUES_PAGE_SIZE)
  const safePage = Math.min(page, pages - 1)
  const pageStart = safePage * ISSUES_PAGE_SIZE
  const pageEnd = pageStart + ISSUES_PAGE_SIZE
  const visiblePageIds = new Set(visibleIssues.slice(pageStart, pageEnd).map((i) => i.id))

  const showUnplaced = hasUnplaced && (filter === 'all' || filter === 'high')
  const visibleTotal = visibleIssues.length + (showUnplaced ? 1 : 0)

  const unplacedShownIds = invalidRecords.slice(0, MAX_INLINE_UNPLACED_IDS).map((r) => r.id).join(', ')
  const unplacedExtra = invalidRecords.length - MAX_INLINE_UNPLACED_IDS
  const unplacedReasonSummary = hasUnplaced ? summarizeInvalidReasons(invalidRecords) : ''

  return (
    <section id="issues" aria-labelledby="issues-heading" className="scroll-mt-20 space-y-4">
      <div>
        <h2 id="issues-heading" className="text-lg font-semibold">
          What&apos;s wrong in the data
        </h2>
        <p className="text-sm text-muted">
          What we found, which filings it affects, and how we handled it.
        </p>
      </div>

      {allCount > 0 && (
        <div
          role="group"
          aria-label="Filter data issues by priority"
          className="no-print flex flex-wrap gap-2"
        >
          {(
            [
              { value: 'all', label: `All (${allCount})` },
              { value: 'high', label: `High priority (${highCount})` },
              { value: 'medium', label: `Check (${checkCount})` },
              { value: 'low', label: `Note (${noteCount})` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={filter === opt.value}
              onClick={() => onFilterChange(opt.value)}
              className={`min-h-[44px] rounded-full border px-4 text-sm font-medium transition ${
                filter === opt.value
                  ? 'border-accent bg-accent text-white'
                  : 'border-line bg-white text-ink hover:bg-paper'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {hasUnplaced && (
        <div
          className={`print-card rounded-2xl border border-loss/40 bg-lossSoft p-4 sm:p-5 ${
            showUnplaced ? '' : 'hidden print:block'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-[28px] items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-loss">
              High priority
            </span>
            <span className="text-xs font-medium text-loss">Unplaced records</span>
          </div>
          <p className="mt-2 min-w-0 text-base font-medium text-ink [overflow-wrap:anywhere]">
            {invalidRecords.length} record{invalidRecords.length === 1 ? '' : 's'} could not be placed on the timeline ({unplacedShownIds}
            {unplacedExtra > 0 ? `... and ${unplacedExtra} more` : ''}).
          </p>
          {unplacedExtra > 0 && (
            <p className="hidden print:block mt-1 min-w-0 break-all text-xs text-muted">
              All unplaced IDs: {invalidRecords.map((r) => r.id).join(', ')}
            </p>
          )}
          <p className="mt-1 text-sm text-muted">{unplacedReasonSummary}</p>
        </div>
      )}

      {allCount === 0 ? (
        <p className="rounded-2xl border border-line bg-white p-5 text-sm text-muted shadow-sm">
          No data problems flagged in this file.
        </p>
      ) : (
        <>
          {visibleTotal === 0 && (
            <div className="no-print rounded-2xl border border-line bg-white p-5 text-sm text-muted shadow-sm">
              <p>No items in this category.</p>
              <button
                type="button"
                onClick={() => onFilterChange('all')}
                className="mt-3 min-h-[44px] rounded-lg border border-line bg-paper px-4 text-sm font-medium text-accent hover:bg-accentSoft"
              >
                Show all issues
              </button>
            </div>
          )}
          {issues.length > 0 && (
            <>
              <ol className="print-allow-break space-y-3">
                {issues.map((issue) => {
                  const onScreen = visiblePageIds.has(issue.id)
                  const shownIds = issue.filingIds.slice(0, MAX_INLINE_FILING_IDS)
                  const extraIds = issue.filingIds.length - shownIds.length
                  const isHighlighted = revealedIssueId === issue.id
                  const targetRow = issue.fy ? yearByFy.get(issue.fy) : undefined
                  const correction = targetRow?.correction ?? null
                  return (
                    <li
                      key={issue.id}
                      id={`issue-${issue.id}`}
                      className={`print-card scroll-mt-20 rounded-2xl border border-line bg-white p-4 shadow-sm transition-shadow sm:p-5 ${
                        onScreen ? '' : 'hidden print:block'
                      } ${isHighlighted ? 'ring-2 ring-accent ring-offset-2' : ''}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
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
                        {targetRow && onInspectYear && (
                          <button
                            type="button"
                            onClick={() => onInspectYear(targetRow.fy)}
                            className="no-print min-h-[44px] rounded-lg border border-line bg-paper px-3 text-xs font-medium text-accent hover:bg-accentSoft"
                          >
                            Inspect FY {targetRow.fy} →
                          </button>
                        )}
                      </div>
                      <p className="mt-2 min-w-0 text-base font-medium [overflow-wrap:anywhere]">
                        {issue.message}
                      </p>
                      <p className="mt-1 min-w-0 text-sm text-muted [overflow-wrap:anywhere]">
                        {issue.handling}
                      </p>
                      {correction && targetRow && (
                        <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-line/60 bg-paper p-3 text-xs sm:grid-cols-2">
                          <div>
                            <span className="font-semibold uppercase tracking-wide text-muted">
                              As filed ({correction.fromUnit})
                            </span>
                            <p className="tabular mt-0.5 font-medium text-ink">
                              Rev {formatLakhExact(correction.filedRevenueLakh)} · Profit{' '}
                              {formatLakhExact(correction.filedProfitLakh)}
                            </p>
                          </div>
                          <div>
                            <span className="font-semibold uppercase tracking-wide text-accent">
                              Corrected ({correction.toUnit})
                            </span>
                            <p className="tabular mt-0.5 font-medium text-ink">
                              Rev {formatLakhExact(targetRow.revenueLakh)} · Profit{' '}
                              {formatLakhExact(targetRow.profitLakh)}
                            </p>
                          </div>
                        </div>
                      )}
                      {shownIds.length > 0 && (
                        <p className="mt-2 min-w-0 break-all text-xs text-muted">
                          Filings: {shownIds.join(', ')}
                          {extraIds > 0 ? ` (+${extraIds} more)` : ''}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ol>
              {pages > 1 && (
                <div className="no-print flex flex-wrap items-center justify-between gap-2 text-sm">
                  <button
                    type="button"
                    disabled={safePage === 0}
                    onClick={() => onPageChange(safePage - 1)}
                    className="min-h-[44px] rounded-lg border border-line bg-white px-4 font-medium text-accent disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="tabular text-muted">
                    Showing {pageStart + 1}–{Math.min(pageEnd, visibleIssues.length)} of{' '}
                    {visibleIssues.length} issues
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= pages - 1}
                    onClick={() => onPageChange(safePage + 1)}
                    className="min-h-[44px] rounded-lg border border-line bg-white px-4 font-medium text-accent disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  )
}
