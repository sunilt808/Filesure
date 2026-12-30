import { useEffect, useMemo, useState } from 'react'
import { formatLakh, formatPct } from '../logic/format'
import { pairLoans } from '../logic/loans'
import type { Issue, Story, YearRow } from '../logic/types'
import {
  describeEvent,
  filterTimelineYears,
  issueBadge,
  type TimelineFilter,
} from '../logic/view'

const TIMELINE_EVENTS_PREVIEW = 25

interface TimelineProps {
  story: Story
  onRevealIssue?: (issueId: string) => void
}

export function Timeline({ story, onRevealIssue }: TimelineProps) {
  const [filter, setFilter] = useState<TimelineFilter>('all')
  const [expandedYears, setExpandedYears] = useState<Record<string, boolean>>({})
  useEffect(() => {
    setFilter('all')
    setExpandedYears({})
  }, [story])

  const issuesById = useMemo(
    () => new Map<string, Issue>(story.issues.map((i) => [i.id, i])),
    [story.issues],
  )
  const { doubtfulFilingUids, orphanFilingUids } = useMemo(() => {
    const { pairs, unmatchedRepayments } = pairLoans(story.events)
    return {
      doubtfulFilingUids: new Set(
        pairs.filter((p) => p.conflict && p.repayment).map((p) => p.repayment!.uid),
      ),
      orphanFilingUids: new Set(unmatchedRepayments.map((r) => r.uid)),
    }
  }, [story.events])

  const partYearFy = story.summary.partYearFy
  const partYearNextFy = partYearFy
    ? `${Number(partYearFy.slice(0, 4)) + 1}-${String((Number(partYearFy.slice(0, 4)) + 2) % 100).padStart(2, '0')}`
    : null

  const accountsYears = useMemo(() => filterTimelineYears(story.years, 'accounts'), [story.years])
  const governanceYears = useMemo(() => filterTimelineYears(story.years, 'governance'), [story.years])
  const visibleYears = useMemo(() => filterTimelineYears(story.years, filter), [story.years, filter])
  const visibleFySet = useMemo(() => new Set(visibleYears.map((y) => y.fy)), [visibleYears])
  const emptyLabel = filter === 'accounts' ? 'accounts' : 'loans or governance'

  return (
    <section aria-labelledby="timeline-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="timeline-heading" className="scroll-mt-20 text-lg font-semibold">
            Year by year
          </h2>
          <p className="text-sm text-muted">
            Accounts and company events together, in FY order (April to March).
          </p>
        </div>
        <p className="text-xs text-muted">
          Showing {visibleYears.length} of {story.years.length} financial years
        </p>
      </div>

      {story.years.length > 0 && (
        <div
          role="group"
          aria-label="Filter timeline by filing type"
          className="no-print flex flex-wrap gap-2"
        >
          {(
            [
              { value: 'all', label: `All (${story.years.length})` },
              { value: 'accounts', label: `Accounts only (${accountsYears.length})` },
              { value: 'governance', label: `Loans & Governance (${governanceYears.length})` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={filter === opt.value}
              onClick={() => setFilter(opt.value)}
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

      {visibleYears.length === 0 && (
        <div className="no-print rounded-2xl border border-line bg-white p-5 text-sm text-muted shadow-sm">
          <p>No {emptyLabel} events in this file.</p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-3 min-h-[44px] rounded-lg border border-line bg-paper px-4 text-sm font-medium text-accent hover:bg-accentSoft"
          >
            Show all years
          </button>
        </div>
      )}

      {story.years.length > 0 && (
        <ol className="print-allow-break relative space-y-4 border-l-2 border-line pl-5 sm:pl-6">
          {story.years.map((row, origIdx) => {
            const inFilter = visibleFySet.has(row.fy)
            return (
              <TimelineCard
                key={row.fy}
                row={row}
                inFilter={inFilter}
                previousStatus={origIdx > 0 ? story.years[origIdx - 1].status : null}
                issuesById={issuesById}
                doubtfulFilingUids={doubtfulFilingUids}
                orphanFilingUids={orphanFilingUids}
                partYearFy={partYearNextFy === row.fy ? partYearFy : null}
                expanded={Boolean(expandedYears[row.fy])}
                onToggleExpand={() =>
                  setExpandedYears((prev) => ({ ...prev, [row.fy]: !prev[row.fy] }))
                }
                onRevealIssue={onRevealIssue}
              />
            )
          })}
        </ol>
      )}
    </section>
  )
}

function TimelineCard({
  row,
  inFilter,
  previousStatus,
  issuesById,
  doubtfulFilingUids,
  orphanFilingUids,
  partYearFy,
  expanded,
  onToggleExpand,
  onRevealIssue,
}: {
  row: YearRow
  inFilter: boolean
  previousStatus: YearRow['status'] | null
  issuesById: Map<string, Issue>
  doubtfulFilingUids: Set<string>
  orphanFilingUids: Set<string>
  partYearFy: string | null
  expanded: boolean
  onToggleExpand: () => void
  onRevealIssue?: (issueId: string) => void
}) {
  const badIssues = row.issueIds
    .map((id) => issuesById.get(id))
    .filter((i): i is Issue => Boolean(i))

  const hasHighIssue = badIssues.some((i) => i.severity === 'high')
  const shownEvents = expanded ? row.events : row.events.slice(0, TIMELINE_EVENTS_PREVIEW)
  const hiddenEventCount = row.events.length - shownEvents.length

  return (
    <li
      className={`print-card relative rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6 ${
        inFilter ? '' : 'hidden print:block'
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute -left-[27px] top-6 h-3 w-3 rounded-full border-2 sm:-left-[31px] ${
          row.status === 'missing'
            ? 'border-loss bg-white'
            : hasHighIssue
              ? 'border-loss bg-lossSoft'
              : 'border-accent bg-accent'
        }`}
      />
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold">FY {row.fy}</h3>
        {badIssues.map((issue) => (
          <a
            key={issue.id}
            href={`#issue-${issue.id}`}
            onClick={(e) => {
              if (onRevealIssue) {
                e.preventDefault()
                onRevealIssue(issue.id)
              }
            }}
            className={`inline-flex min-h-[44px] items-center rounded-full px-3 py-1 text-xs font-medium transition-opacity hover:opacity-80 ${
              issue.severity === 'high'
                ? 'bg-lossSoft text-loss'
                : issue.severity === 'medium'
                  ? 'bg-accentSoft text-accent'
                  : 'bg-paper text-muted'
            }`}
          >
            {issueBadge(issue)}
          </a>
        ))}
      </div>

      {row.status === 'accounts' ? (
        <div className="mt-4 space-y-3">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-paper px-3 py-2">
              <dt className="text-xs text-muted">Revenue</dt>
              <dd className="tabular text-base font-semibold">{formatLakh(row.revenueLakh)}</dd>
            </div>
            <div className="rounded-xl bg-paper px-3 py-2">
              <dt className="text-xs text-muted">Profit</dt>
              <dd
                className={`tabular text-base font-semibold ${
                  row.profitLakh !== null && row.profitLakh < 0 ? 'text-loss' : ''
                }`}
              >
                {formatLakh(row.profitLakh)}
                {row.profitLakh !== null && row.profitLakh < 0 && (
                  <span className="ml-1 text-xs font-medium">loss</span>
                )}
              </dd>
            </div>
            <div className="rounded-xl bg-paper px-3 py-2">
              <dt className="text-xs text-muted">Margin</dt>
              <dd className="tabular text-base font-semibold">{formatPct(row.marginPct, 2)}</dd>
            </div>
          </dl>
          <p className="text-xs text-muted">
            Filing {row.filingId}
            {row.correction && (
              <>
                {' '}
                · As filed: {formatLakh(row.correction.filedRevenueLakh)} revenue /{' '}
                {formatLakh(row.correction.filedProfitLakh)} profit in &quot;
                {row.correction.fromUnit}&quot;; read as &quot;{row.correction.toUnit}&quot;
              </>
            )}
            {row.yoyRevenuePct === null && previousStatus === 'missing' && (
              <> · No year-on-year change: the previous year has no accounts</>
            )}
            {row.yoyRevenuePct !== null && (
              <>
                {' '}
                · Revenue change {formatPct(row.yoyRevenuePct)}
                {partYearFy && ` (against part-year FY ${partYearFy})`}
              </>
            )}
          </p>
        </div>
      ) : (
        <p className="mt-3 rounded-xl bg-paper px-3 py-3 text-sm text-muted">
          {row.events.length > 0
            ? `No annual accounts on file for FY ${row.fy} — ${row.events.length} other filing${row.events.length === 1 ? '' : 's'} below (no estimates).`
            : `No accounts filed for FY ${row.fy}. Shown as a gap, with no estimate.`}
        </p>
      )}

      {shownEvents.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <ul className="space-y-2 text-sm">
            {shownEvents.map((event) => (
              <li key={event.uid} className="flex flex-wrap items-baseline gap-2">
                <span className="min-w-0 max-w-full break-all font-medium text-accent">
                  {event.id}
                </span>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere] text-ink">
                  {describeEvent(event, doubtfulFilingUids, orphanFilingUids)}
                </span>
              </li>
            ))}
          </ul>
          {row.events.length > TIMELINE_EVENTS_PREVIEW && (
            <button
              type="button"
              onClick={onToggleExpand}
              className="no-print mt-3 min-h-[44px] rounded-lg border border-line bg-paper px-3.5 text-xs font-medium text-accent hover:bg-accentSoft"
            >
              {expanded
                ? `Show first ${TIMELINE_EVENTS_PREVIEW} events`
                : `Show all ${row.events.length} events for FY ${row.fy} (+${hiddenEventCount} more)`}
            </button>
          )}
        </div>
      )}
    </li>
  )
}
