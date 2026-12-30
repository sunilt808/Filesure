import { formatInr, formatShortDate } from './format'
import type { Issue, NormalisedFiling } from './types'

export const CHART_WINDOW = 15
export const PAGE_SIZE = 10

export function chartWindow<T>(items: T[], showAll: boolean): T[] {
  return showAll ? items : items.slice(-CHART_WINDOW)
}

export function selectChartTicks(fys: string[], maxTicks: number): string[] {
  if (fys.length <= maxTicks || maxTicks <= 1) return fys
  const step = Math.ceil((fys.length - 1) / (maxTicks - 1))
  const indices: number[] = []
  for (let i = 0; i < fys.length - 1; i += step) {
    indices.push(i)
  }
  const lastIdx = fys.length - 1
  if (indices[indices.length - 1] !== lastIdx) {
    indices.push(lastIdx)
  }
  return indices.map((i) => fys[i])
}

export function paginate<T>(items: T[], page: number, pageSize = PAGE_SIZE): T[] {
  const start = Math.max(0, page) * pageSize
  return items.slice(start, start + pageSize)
}

export function pageCount(total: number, pageSize = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize))
}

function formatCroreIfLarge(value: number | null): string {
  if (value === null || value < 10_000_000) return ''
  return ` (${(value / 10_000_000).toFixed(1)} crore)`
}

export function describeEvent(
  filing: NormalisedFiling,
  conflictFilingUids: Set<string> = new Set(),
): string {
  const f = filing.fields
  const amount = typeof f.amount_inr === 'number' ? f.amount_inr : null
  const raise = typeof f.raised_inr === 'number' ? f.raised_inr : null
  const capital = typeof f.capital_inr === 'number' ? f.capital_inr : null
  const doubt = conflictFilingUids.has(filing.uid) ? ' — date in doubt' : ''

  switch (filing.kind) {
    case 'incorporation': {
      const directors = Array.isArray(f.directors) ? f.directors.join(', ') : ''
      return `Incorporated on ${formatShortDate(filing.filed)} by ${directors || 'the founders'}${capital !== null ? `; capital ${formatInr(capital)}${formatCroreIfLarge(capital)}` : ''}.`
    }
    case 'share-allotment': {
      const shares = typeof f.shares === 'number' ? f.shares.toLocaleString('en-IN') : ''
      const perShare = typeof f.shares === 'number' && f.shares > 0 && raise !== null ? ` (₹${Math.round(raise / f.shares)} each)` : ''
      return `${shares ? `${shares} shares allotted` : 'Shares allotted'}${raise !== null ? ` for ${formatInr(raise)}${formatCroreIfLarge(raise)}` : ''}${perShare} on ${formatShortDate(filing.filed)}.`
    }
    case 'loan-registered': {
      return `${amount !== null ? formatInr(amount) + formatCroreIfLarge(amount) + ' loan' : 'Loan'} registered with ${String(f.lender ?? 'a lender')} on ${formatShortDate(filing.filed)}.`
    }
    case 'loan-repaid': {
      return `${amount !== null ? formatInr(amount) + formatCroreIfLarge(amount) + ' loan' : 'Loan'} marked repaid to ${String(f.lender ?? 'a lender')} on ${formatShortDate(filing.filed)}${doubt}.`
    }
    case 'director-left':
      return `${String(f.name ?? 'A director')} left as director on ${formatShortDate(filing.filed)}.`
    case 'director-joined':
      return `${String(f.name ?? 'A director')} joined as director on ${formatShortDate(filing.filed)}.`
    case 'annual-return': {
      const count = typeof f.shareholders === 'number' ? ` (${f.shareholders} shareholders)` : ''
      return `Annual return filed on ${formatShortDate(filing.filed)}${count}.`
    }
    case 'accounts':
      return `Accounts filed on ${formatShortDate(filing.filed)} (${filing.form}).`
    default:
      return `${filing.form} filed on ${formatShortDate(filing.filed)}.`
  }
}

export function formatRawValue(value: unknown, maxLength = 160): string {
  if (value === null) return 'null'
  if (value === undefined) return '—'
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value)
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text
}

export function issueBadge(issue: Issue): string {
  if (issue.id.startsWith('unit-outlier-')) return 'Unit corrected'
  if (issue.id.startsWith('suspected-unit-')) return 'Unit to verify'
  if (issue.id.startsWith('derived-fy-note')) return 'Estimated FY'
  if (issue.id.startsWith('missing-accounts-')) return 'No accounts'
  if (issue.id.startsWith('revision-')) return 'Revised filing'
  if (issue.id.startsWith('conflict-')) return 'Conflicting accounts'
  if (issue.id.startsWith('loan-conflict-')) return 'Date conflict'
  if (issue.id.startsWith('loan-orphan-')) return 'Unmatched loan'
  if (issue.id.startsWith('duplicate-')) return 'Duplicate'
  if (issue.severity === 'high') return 'High priority'
  return issue.severity === 'medium' ? 'Check' : 'Data note'
}
