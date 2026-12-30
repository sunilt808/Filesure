import { useEffect, useState } from 'react'
import { formatLakh } from '../logic/format'
import type { InvalidRecord, NormalisedFiling, Story } from '../logic/types'
import { formatRawValue, paginate, pageCount } from '../logic/view'

const RAW_PAGE_SIZE = 50

interface RawListProps {
  story: Story
}

const skipKeys = new Set([
  'id', 'form', 'filed', 'financial_year', 'unit', 'revenue', 'profit', 'note',
])

export function RawList({ story }: RawListProps) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [invalidPage, setInvalidPage] = useState(0)
  useEffect(() => {
    setPage(0)
    setInvalidPage(0)
  }, [story])

  const all = story.events
  const pages = pageCount(all.length, RAW_PAGE_SIZE)
  const safePage = Math.min(page, pages - 1)
  const visible = open ? paginate(all, safePage, RAW_PAGE_SIZE) : []

  const invalidAll = story.invalidRecords
  const invalidPages = pageCount(invalidAll.length, RAW_PAGE_SIZE)
  const safeInvalidPage = Math.min(invalidPage, invalidPages - 1)
  const visibleInvalid = open ? paginate(invalidAll, safeInvalidPage, RAW_PAGE_SIZE) : []

  const total = all.length + invalidAll.length

  return (
    <>
      <p className="print-only text-xs text-muted">
        Raw filing JSON omitted from print view; available via Download JSON.
      </p>
      <section aria-labelledby="raw-heading" className="no-print rounded-2xl border border-line bg-white">
        <details
          className="group"
          open={open}
          onToggle={(e) => setOpen(e.currentTarget.open)}
        >
          <summary
            id="raw-heading"
            className="flex min-h-[48px] cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-3 text-base font-semibold sm:px-6"
          >
            <span>All filings as filed ({total})</span>
            <span className="text-sm font-normal text-muted">
              {open ? 'Hide details' : 'Show details'}
            </span>
          </summary>

          {open && (
            <div className="space-y-6 border-t border-line px-4 py-4 sm:px-6">
              <p className="text-sm text-muted">
                Original filing values as received (sorted by filing date for reading; values longer
                than 160 characters are shortened — use Download JSON for the exact original text).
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
                        Showing {safePage * RAW_PAGE_SIZE + 1}–
                        {Math.min((safePage + 1) * RAW_PAGE_SIZE, all.length)} of {all.length} records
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

              {invalidAll.length > 0 && (
                <div className="space-y-3 border-t border-line pt-4">
                  <h3 className="text-sm font-semibold text-loss">
                    Records that could not be placed ({invalidAll.length})
                  </h3>
                  <ol className="space-y-3">
                    {visibleInvalid.map((record) => (
                      <InvalidCard key={record.uid} record={record} />
                    ))}
                  </ol>
                  {invalidPages > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <button
                        type="button"
                        disabled={safeInvalidPage === 0}
                        onClick={() => setInvalidPage(safeInvalidPage - 1)}
                        className="min-h-[44px] rounded-lg border border-line px-4 font-medium text-accent disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <span className="tabular text-muted">
                        Showing {safeInvalidPage * RAW_PAGE_SIZE + 1}–
                        {Math.min((safeInvalidPage + 1) * RAW_PAGE_SIZE, invalidAll.length)} of{' '}
                        {invalidAll.length} unplaced
                      </span>
                      <button
                        type="button"
                        disabled={safeInvalidPage >= invalidPages - 1}
                        onClick={() => setInvalidPage(safeInvalidPage + 1)}
                        className="min-h-[44px] rounded-lg border border-line px-4 font-medium text-accent disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </details>
      </section>
    </>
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
