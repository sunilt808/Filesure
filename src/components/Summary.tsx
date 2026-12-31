import { formatInr, formatInrCompact, formatLakh, formatShortDate } from '../logic/format'
import type { LoanStatus, Story } from '../logic/types'

interface SummaryProps {
  story: Story
  isCustom: boolean
  chartsReady?: boolean
  onDownload: () => void
  onInspectYear?: (fy: string) => void
  onOpenChecks?: (issueId?: string) => void
}

export function Summary({
  story,
  isCustom,
  chartsReady = true,
  onDownload,
  onInspectYear,
  onOpenChecks,
}: SummaryProps) {
  const { summary } = story
  const latestProfitIsLoss =
    summary.latestProfitLakh !== null && summary.latestProfitLakh < 0
  const yearCount = summary.yearCount
  const fallbackNote = isCustom
    ? 'Figures from your uploaded JSON (not independently verified).'
    : 'Made-up company and figures for this project.'
  const printDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
  const spanLabel =
    summary.firstFy && summary.lastFy
      ? summary.firstFy === summary.lastFy
        ? `FY ${summary.firstFy} (1 financial year)`
        : `FY ${summary.firstFy} to FY ${summary.lastFy} (${yearCount} financial years)`
      : null

  return (
    <header className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="print-only text-xs font-semibold uppercase tracking-widest text-accent">
            FileSure Company Story — Client Brief · {printDate}
          </p>
          <p className="no-print text-xs font-semibold uppercase tracking-widest text-accent">
            FileSure Company Story
          </p>
          <h1 className="break-words text-2xl font-semibold leading-tight sm:text-3xl">
            {story.company}
          </h1>
          <p className="text-sm text-muted">
            {story.note && !isCustom ? story.note : fallbackNote}
            {spanLabel && <> · {spanLabel}</>}
          </p>
          <p className="print-only text-xs text-muted">
            Generated locally from uploaded JSON. Verify flagged figures against original MCA filings.
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!chartsReady}
            title={!chartsReady ? 'Preparing charts...' : undefined}
            className="min-h-[44px] shrink-0 rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink shadow-sm transition-colors hover:border-accent hover:bg-accentSoft hover:text-accent disabled:opacity-50"
          >
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="min-h-[44px] shrink-0 rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink shadow-sm transition-colors hover:border-accent hover:bg-accentSoft hover:text-accent"
          >
            Download filings (JSON)
          </button>
        </div>
      </div>

      <section aria-labelledby="story-heading" className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <h2 id="story-heading" className="scroll-mt-20 text-lg font-semibold">
          The story in a minute
        </h2>
        <div className="mt-3 space-y-2 text-base leading-relaxed">
          {summary.sentences.map((sentence, index) => (
            <p key={index}>{sentence}</p>
          ))}
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-line/60 border-t-2 border-t-accent bg-paper p-3.5">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Latest revenue
            </dt>
            <dd className="tabular mt-1 text-lg font-semibold text-ink">
              {formatLakh(summary.latestRevenueLakh)}
            </dd>
            <dd className="text-xs text-muted">
              {summary.latestRevenueLakh !== null && summary.latestAccountsFy
                ? `FY ${summary.latestAccountsFy}`
                : 'Not stated'}
            </dd>
          </div>
          <div
            className={`rounded-xl border border-line/60 border-t-2 bg-paper p-3.5 ${
              latestProfitIsLoss ? 'border-t-loss' : 'border-t-accent'
            }`}
          >
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Latest profit
            </dt>
            <dd
              className={`tabular mt-1 text-lg font-semibold ${
                latestProfitIsLoss ? 'text-loss' : 'text-ink'
              }`}
            >
              {formatLakh(summary.latestProfitLakh)}
            </dd>
            <dd className={`text-xs ${latestProfitIsLoss ? 'font-medium text-loss' : 'text-muted'}`}>
              {latestProfitIsLoss ? 'Loss' : summary.latestProfitLakh !== null ? 'Profit' : 'Not stated'}
            </dd>
          </div>
          <div className="rounded-xl border border-line/60 border-t-2 border-t-muted/50 bg-paper p-3.5">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Loss years
            </dt>
            <dd className="tabular mt-1 text-lg font-semibold text-ink">
              {summary.lossYears.length}
            </dd>
            <dd className="break-words text-xs text-muted">
              {summary.lossYears.length > 0
                ? `FY ${summary.lossYears.join(', FY ')}`
                : 'None in this file'}
            </dd>
          </div>
          <div
            className={`rounded-xl border border-line/60 border-t-2 bg-paper p-3.5 ${
              story.issues.some((i) => i.severity === 'high') || story.invalidRecords.length > 0
                ? 'border-t-loss'
                : 'border-t-muted/50'
            }`}
          >
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Things to check
            </dt>
            <dd className="tabular mt-1 text-lg font-semibold text-ink">
              {summary.issueCount}
            </dd>
            <dd className="text-xs text-muted">
              {summary.highIssueCount} high priority
            </dd>
          </div>
        </dl>

        {story.issues.some((i) => i.severity === 'high') && (
          <div className="mt-5 rounded-xl border border-line bg-paper p-3.5">
            <h3 className="text-sm font-semibold">Check these before relying on the figures</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
              {story.issues
                .filter((i) => i.severity === 'high')
                .slice(0, 3)
                .map((i) => (
                  <li key={i.id} className="break-words">
                    {i.fy && onInspectYear ? (
                      <button
                        type="button"
                        onClick={() => onInspectYear(i.fy!)}
                        className="min-h-[44px] py-1 text-left hover:text-accent"
                      >
                        <span>{i.message}</span>
                        <span className="no-print ml-1.5 inline-block text-xs font-medium text-accent underline">
                          Inspect FY {i.fy} →
                        </span>
                      </button>
                    ) : onOpenChecks ? (
                      <button
                        type="button"
                        onClick={() => onOpenChecks(i.id)}
                        className="min-h-[44px] py-1 text-left hover:text-accent"
                      >
                        <span>{i.message}</span>
                        <span className="no-print ml-1.5 inline-block text-xs font-medium text-accent underline">
                          View check →
                        </span>
                      </button>
                    ) : (
                      i.message
                    )}
                  </li>
                ))}
            </ul>
            {onOpenChecks ? (
              <button
                type="button"
                onClick={() => onOpenChecks()}
                className="no-print mt-1 inline-flex min-h-[44px] items-center text-sm font-medium text-accent underline"
              >
                See how each one was handled
              </button>
            ) : (
              <a href="#issues" className="no-print mt-1 inline-flex min-h-[44px] items-center text-sm font-medium text-accent underline">
                See how each one was handled
              </a>
            )}
          </div>
        )}

        <CapitalOwnershipSection story={story} />
        <LoansStatusSection story={story} />
      </section>
    </header>
  )
}

function CapitalOwnershipSection({ story }: { story: Story }) {
  const { incorporation, allotments, totalRaisedInr, shareholderTrail } = story.capitalOwnership
  if (!incorporation && allotments.length === 0 && shareholderTrail.length === 0) {
    return null
  }
  const shownAllotments = allotments.slice(0, 3)
  const extraAllotments = allotments.length - shownAllotments.length

  return (
    <div className="mt-5 border-t border-line pt-5">
      <h3 className="text-sm font-semibold text-ink">Capital &amp; ownership</h3>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="min-w-0 rounded-xl border border-line/60 bg-paper p-3.5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Incorporation capital
          </p>
          {incorporation && incorporation.capitalInr !== null ? (
            <>
              <p className="tabular mt-1 text-base font-semibold text-ink">
                {formatInr(incorporation.capitalInr)}
              </p>
              <p className="text-xs text-muted">
                {formatInrCompact(incorporation.capitalInr)} · {formatShortDate(incorporation.date)}
              </p>
            </>
          ) : (
            <p className="mt-1 text-xs text-muted">Not stated in this file.</p>
          )}
        </div>

        <div className="min-w-0 rounded-xl border border-line/60 bg-paper p-3.5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Share allotment raises
          </p>
          {allotments.length > 0 ? (
            <>
              <p className="tabular mt-1 text-base font-semibold text-ink">
                {totalRaisedInr !== null ? formatInr(totalRaisedInr) : 'Amount not stated'}
              </p>
              <ul className="mt-1 space-y-1 text-xs text-muted">
                {shownAllotments.map((a, idx) => (
                  <li key={`${a.id}-${idx}`} className="min-w-0 [overflow-wrap:anywhere]">
                    {a.shares !== null ? `${a.shares.toLocaleString('en-IN')} shares` : 'Shares'}
                    {a.raisedInr !== null ? ` · ${formatInr(a.raisedInr)}` : ''}
                    {a.perShareInr !== null
                      ? ` (₹${a.perShareInr}/sh)`
                      : ' (per-share price not stated)'}
                    {` · ${formatShortDate(a.date)}`}
                  </li>
                ))}
                {extraAllotments > 0 && (
                  <li className="text-xs font-medium text-accent">
                    + {extraAllotments} more (see timeline)
                  </li>
                )}
              </ul>
            </>
          ) : (
            <p className="mt-1 text-xs text-muted">Not stated in this file.</p>
          )}
        </div>

        <div className="min-w-0 rounded-xl border border-line/60 bg-paper p-3.5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Shareholder progression
          </p>
          {shareholderTrail.length > 0 ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-2">
              {shareholderTrail.map((s, idx) => (
                <div key={`${s.id}-${s.fy}-${idx}`} className="flex items-center gap-2">
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-sm text-muted">
                      →
                    </span>
                  )}
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="tabular text-base font-semibold text-ink">{s.count}</span>
                    <span className="text-xs text-muted">FY {s.fy}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs text-muted">Not stated in this file.</p>
          )}
        </div>
      </div>
    </div>
  )
}

const loanBadgeClass: Record<LoanStatus, string> = {
  Repaid: 'bg-accentSoft text-accent',
  'Partially repaid': 'bg-accentSoft text-ink border border-accent/30',
  Open: 'bg-paper text-ink border border-line',
  'Date conflict — verify': 'bg-lossSoft text-loss',
}

function LoansStatusSection({ story }: { story: Story }) {
  const { items, counts, unmatchedCount } = story.loans
  if (items.length === 0 && unmatchedCount === 0) {
    return null
  }
  const shownItems = items.slice(0, 20)
  const extraItems = items.length - shownItems.length

  return (
    <div className="mt-5 border-t border-line pt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">Loans &amp; charges</h3>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-paper px-2.5 py-0.5 font-medium text-ink">
            Open: {counts.open}
          </span>
          {counts.partial > 0 && (
            <span className="rounded-full bg-accentSoft px-2.5 py-0.5 font-medium text-ink">
              Partially repaid: {counts.partial}
            </span>
          )}
          <span className="rounded-full bg-accentSoft px-2.5 py-0.5 font-medium text-accent">
            Repaid: {counts.repaid}
          </span>
          {counts.conflict > 0 && (
            <span className="rounded-full bg-lossSoft px-2.5 py-0.5 font-medium text-loss">
              Date conflict — verify: {counts.conflict}
            </span>
          )}
        </div>
      </div>

      {shownItems.length > 0 && (
        <ul className="mt-3 space-y-2">
          {shownItems.map((item) => (
            <li
              key={item.key}
              className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-line/60 bg-paper px-3.5 py-2.5 text-sm"
            >
              <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <span className="font-medium text-ink">{item.lenderLabel}</span>
                <span className="text-muted"> · {item.amountLabel}</span>
                <p className="mt-0.5 text-xs text-muted">
                  Registered {formatShortDate(item.regDate)} ({item.regId})
                  {item.payDate && item.payId
                    ? item.status === 'Date conflict — verify'
                      ? ` · Repayment form dated ${formatShortDate(item.payDate)} (${item.payId}) — before registration`
                      : ` · Repaid ${formatShortDate(item.payDate)} (${item.payId})`
                    : ''}
                </p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${loanBadgeClass[item.status]}`}
              >
                {item.status}
              </span>
            </li>
          ))}
        </ul>
      )}
      {extraItems > 0 && (
        <p className="mt-2 text-xs font-medium text-muted">
          + {extraItems} more loan entries — see year cards below.
        </p>
      )}

      {unmatchedCount > 0 && (
        <p className="mt-2 text-xs text-muted">
          {unmatchedCount} repayment{unmatchedCount === 1 ? '' : 's'} with no prior registration in this file.
        </p>
      )}
      <p className="mt-2 text-xs text-muted">
        Matched by lender name and amount in filing-date order. Verify against MCA charge register (CHG-1 / CHG-4).
      </p>
    </div>
  )
}
