import { useEffect, useState } from 'react'
import { formatLakh } from '../logic/format'
import type { InvalidRecord, NormalisedFiling, Story } from '../logic/types'
import { formatRawValue, paginate, pageCount } from '../logic/view'

interface RawListProps {
  story: Story
}

const skipKeys = new Set([
  'id', 'form', 'filed', 'financial_year', 'unit', 'revenue', 'profit', 'note',
])

export function RawList({ story }: RawListProps) {
  const [page, setPage] = useState(0)
  useEffect(() => setPage(0), [story])

  const all = story.events
  const pages = pageCount(all.length)
  const safePage = Math.min(page, pages - 1)
  const visible = paginate(all, safePage)
  const total = all.length + story.invalidRecords.length

  return (
    <section aria-labelledby="raw-heading" className="rounded-2xl border border-line bg-white">
      <details className="group">
        <summary
          id="raw-heading"
          className="flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-3 text-base font-semibold sm:px-6"
        >
          <span>All filings as filed ({total})</span>
          <span className="text-sm font-normal text-muted">Show details</span>
        </summary>

        <div className="space-y-6 border-t border-line px-4 py-4 sm:px-6">
          <p className="text-sm text-muted">
            Every record exactly as it appeared in the JSON, including duplicates and dates
            before parsing.
          </p>

          {all.length === 0 ? (
            <p className="text-sm text-muted">No filings to show.</p>
          ) : (
            <>
              <ol className="space-y-3">
                {visible.map((filing) => (
                  <RawCard key={filing.uid} filing={filing} />
                ))}
              </ol>
              {pages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <button
                    type="button"
                    disabled={safePage === 0}
                    onClick={() => setPage(safePage - 1)}
                    className="min-h-[44px] rounded-lg border border-line px-4 font-medium text-accent disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="tabular text-muted">
                    Page {safePage + 1} of {pages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= pages - 1}
                    onClick={() => setPage(safePage + 1)}
                    className="min-h-[44px] rounded-lg border border-line px-4 font-medium text-accent disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}

          {story.invalidRecords.length > 0 && (
            <div className="space-y-3 border-t border-line pt-4">
              <h3 className="text-sm font-semibold text-loss">
                Records that could not be placed ({story.invalidRecords.length})
              </h3>
              <ol className="space-y-3">
                {story.invalidRecords.map((record) => (
                  <InvalidCard key={record.uid} record={record} />
                ))}
              </ol>
            </div>
          )}
        </div>
      </details>
    </section>
  )
}

function RawCard({ filing }: { filing: NormalisedFiling }) {
  const extras = Object.entries(filing.fields).filter(([key]) => !skipKeys.has(key))
  return (
    <li className="min-w-0 rounded-xl bg-paper p-3 text-sm">
      <div className="flex min-w-0 flex-wrap items-baseline gap-2">
        <span className="min-w-0 break-all font-semibold text-accent">{filing.id}</span>
        <span className="min-w-0 [overflow-wrap:anywhere] font-medium">{filing.form}</span>
        <span className="text-xs text-muted">Filed {filing.filedRaw || 'date unknown'}</span>
        {filing.financialYear && (
          <span className="text-xs text-muted">
            FY {filing.financialYear}
            {filing.fyDerived ? ' (derived)' : ''}
          </span>
        )}
      </div>
      {(filing.revenueRaw !== null || filing.profitRaw !== null || filing.unit) && (
        <p className="tabular mt-1 min-w-0 [overflow-wrap:anywhere] text-xs text-muted">
          As filed: unit &quot;{filing.unit ?? 'none'}&quot;
          {filing.revenueRaw !== null && ` · revenue ${formatRawValue(filing.revenueRaw)}`}
          {filing.profitRaw !== null && ` · profit ${formatRawValue(filing.profitRaw)}`}
          {filing.revenueLakh !== null && ` · converted ${formatLakh(filing.revenueLakh)} revenue`}
        </p>
      )}
      {filing.note && (
        <p className="mt-1 min-w-0 [overflow-wrap:anywhere] text-xs text-muted">
          Note: {formatRawValue(filing.note)}
        </p>
      )}
      {extras.length > 0 && (
        <p className="mt-1 min-w-0 [overflow-wrap:anywhere] text-xs text-muted">
          {extras.map(([key, value]) => `${key}: ${formatRawValue(value)}`).join(' · ')}
        </p>
      )}
      {filing.validationErrors.length > 0 && (
        <p className="mt-2 min-w-0 [overflow-wrap:anywhere] rounded-lg bg-lossSoft px-2 py-1 text-xs font-medium text-loss">
          Flagged: {filing.validationErrors.join('; ')}
        </p>
      )}
    </li>
  )
}

function InvalidCard({ record }: { record: InvalidRecord }) {
  return (
    <li className="min-w-0 rounded-xl bg-lossSoft p-3 text-sm">
      <p className="min-w-0 break-all font-medium text-loss">
        {record.id} — row {record.index + 1}
      </p>
      <p className="mt-1 min-w-0 [overflow-wrap:anywhere] text-xs text-loss">
        {record.reasons.join('; ')}
      </p>
      <p className="mt-1 min-w-0 break-all text-xs text-muted">
        {Object.entries(record.fields)
          .map(([key, value]) => `${key}: ${formatRawValue(value)}`)
          .join(' · ')}
      </p>
    </li>
  )
}
