import { formatLakh, formatLakhExact, formatPct } from '../logic/format'
import { pairLoans } from '../logic/loans'
import type { Issue, Story, YearRow } from '../logic/types'
import { describeEvent, formatRawValue, issueBadge } from '../logic/view'

interface YearExplorerProps {
  story: Story
  row: YearRow
  onClose: () => void
  onOpenIssue?: (issueId: string) => void
}

export function YearExplorer({ story, row, onClose, onOpenIssue }: YearExplorerProps) {
  const issuesById = new Map<string, Issue>(story.issues.map((i) => [i.id, i]))
  const yearIssues = row.issueIds
    .map((id) => issuesById.get(id))
    .filter((i): i is Issue => Boolean(i))

  const { pairs, unmatchedRepayments } = pairLoans(story.events)
  const doubtfulUids = new Set(
    pairs.filter((p) => p.conflict && p.repayment).map((p) => p.repayment!.uid),
  )
  const orphanUids = new Set(unmatchedRepayments.map((r) => r.uid))

  const rawFilings = story.events.filter((f) => f.financialYear === row.fy)
  const accountsFiling = rawFilings.find((f) => f.kind === 'accounts') ?? null

  return (
    <section
      id="year-explorer"
      aria-labelledby="year-explorer-heading"
      className="no-print scroll-mt-24 rounded-2xl border-2 border-accent/40 bg-white p-4 shadow-md sm:p-6"
    >
      <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">
            Year explorer
          </p>
          <h3 id="year-explorer-heading" className="text-lg font-semibold text-ink">
            FY {row.fy}
            {row.status === 'missing' && (
              <span className="ml-2 rounded-full bg-lossSoft px-2.5 py-0.5 text-xs font-medium text-loss">
                No accounts filed
              </span>
            )}
            {row.correction ? (
              <span className="ml-2 rounded-full bg-accentSoft px-2.5 py-0.5 text-xs font-medium text-accent">
                Heuristic unit fix — verify
              </span>
            ) : row.status === 'accounts' ? (
              <span className="ml-2 rounded-full bg-paper px-2.5 py-0.5 text-xs font-medium text-muted">
                {accountsFiling?.fyDerived ? 'Reported · FY derived' : 'Reported figures'}
              </span>
            ) : null}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] shrink-0 rounded-lg border border-line bg-paper px-3.5 text-sm font-medium text-ink hover:bg-accentSoft hover:text-accent"
        >
          Close
        </button>
      </div>

      {/* Figures: side-by-side As filed vs Corrected when unit-corrected */}
      <div className="mt-4">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Figures</h4>
        {row.status === 'accounts' ? (
          row.correction ? (
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-paper p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  As filed ({row.correction.fromUnit})
                </p>
                <p className="tabular mt-1 text-base font-semibold text-ink">
                  Revenue: {formatLakhExact(row.correction.filedRevenueLakh)}
                </p>
                <p className="tabular text-sm text-muted">
                  Profit: {formatLakhExact(row.correction.filedProfitLakh)}
                </p>
              </div>
              <div className="rounded-xl border border-accent/40 bg-accentSoft/60 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                  Corrected — heuristic ({row.correction.toUnit})
                </p>
                <p className="tabular mt-1 text-base font-semibold text-ink">
                  Revenue: {formatLakhExact(row.revenueLakh)}
                </p>
                <p className="tabular text-sm text-ink">
                  Profit: {formatLakhExact(row.profitLakh)} · Margin {formatPct(row.marginPct, 2)}
                </p>
                <p className="mt-1.5 text-xs text-muted">
                  {accountsFiling ? `Source filing ${accountsFiling.id} · ` : ''}
                  Auto-detected outlier (unverified — confirm against original filing)
                </p>
              </div>
            </div>
          ) : (
            <dl className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-paper p-3">
                <dt className="text-xs text-muted">Revenue</dt>
                <dd className="tabular text-base font-semibold">{formatLakh(row.revenueLakh)}</dd>
              </div>
              <div className="rounded-xl bg-paper p-3">
                <dt className="text-xs text-muted">Profit</dt>
                <dd
                  className={`tabular text-base font-semibold ${
                    row.profitLakh !== null && row.profitLakh < 0 ? 'text-loss' : ''
                  }`}
                >
                  {formatLakh(row.profitLakh)}
                </dd>
              </div>
              <div className="rounded-xl bg-paper p-3">
                <dt className="text-xs text-muted">Margin</dt>
                <dd className="tabular text-base font-semibold">{formatPct(row.marginPct, 2)}</dd>
              </div>
              <div className="rounded-xl bg-paper p-3">
                <dt className="text-xs text-muted">YoY change</dt>
                <dd className="tabular text-base font-semibold">
                  {formatPct(row.yoyRevenuePct)}
                </dd>
              </div>
            </dl>
          )
        ) : (
          <p className="mt-2 rounded-xl bg-paper p-3 text-sm text-muted">
            No annual accounts filed for FY {row.fy}. Shown as a gap with no estimate.
          </p>
        )}
      </div>

      {/* Events */}
      <div className="mt-4 border-t border-line pt-4">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
          Events ({row.events.length})
        </h4>
        {row.events.length === 0 ? (
          <p className="mt-1 text-sm text-muted">No non-accounts events in FY {row.fy}.</p>
        ) : (
          <ul className="mt-2 space-y-1.5 text-sm">
            {row.events.map((ev) => (
              <li key={ev.uid} className="flex flex-wrap items-baseline gap-2">
                <span className="font-medium text-accent">{ev.id}</span>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere] text-ink">
                  {describeEvent(ev, doubtfulUids, orphanUids)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Problems */}
      <div className="mt-4 border-t border-line pt-4">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
          Problems &amp; checks ({yearIssues.length})
        </h4>
        {yearIssues.length === 0 ? (
          <p className="mt-1 text-sm text-muted">No data issues flagged specifically for FY {row.fy}.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {yearIssues.map((issue) => (
              <li key={issue.id} className="rounded-xl bg-paper p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-accent">{issueBadge(issue)}</span>
                  {onOpenIssue && (
                    <button
                      type="button"
                      onClick={() => onOpenIssue(issue.id)}
                      className="inline-flex min-h-[44px] items-center px-1 text-xs font-medium text-accent underline"
                    >
                      View in Data checks
                    </button>
                  )}
                </div>
                <p className="mt-1 font-medium text-ink">{issue.message}</p>
                <p className="mt-0.5 text-xs text-muted">{issue.handling}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Original filings */}
      <div className="mt-4 border-t border-line pt-4">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
          Original filings in this year ({rawFilings.length})
        </h4>
        {rawFilings.length === 0 ? (
          <p className="mt-1 text-sm text-muted">No filings recorded for FY {row.fy}.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {rawFilings.map((f) => (
              <li key={f.uid} className="rounded-xl bg-paper p-3 text-xs text-muted">
                <span className="font-semibold text-accent">{f.id}</span> ·{' '}
                <span className="font-medium text-ink">{f.form}</span> · Filed{' '}
                {f.filedRaw || 'date unknown'}
                {f.unit && ` · unit "${f.unit}"`}
                {f.revenueRaw !== null && ` · revenue ${formatRawValue(f.revenueRaw)}`}
                {f.profitRaw !== null && ` · profit ${formatRawValue(f.profitRaw)}`}
                {f.note && ` · note "${f.note}"`}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
