import { formatLakh, formatPct, formatShortDate, roundTo } from './format'
import { resolveFilings } from './issues'
import { summarizeLoans } from './loans'
import { normaliseFilings } from './normalise'
import { parseFilingsInput } from './parse'
import { computePerShareInr } from './view'
import type {
  CapitalAllotment,
  CapitalOwnership,
  FilingPayload,
  Issue,
  NormalisedFiling,
  Story,
  StorySummary,
  YearRow,
} from './types'

function fyStart(fy: string): number {
  return Number(fy.slice(0, 4))
}

function formatFyStart(start: number): string {
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`
}

function nextFy(fy: string): string {
  return formatFyStart(fyStart(fy) + 1)
}

function buildOrderedFys(presentFys: string[]): string[] {
  const unique = [...new Set(presentFys)].sort((a, b) => fyStart(a) - fyStart(b))
  if (unique.length <= 1) return unique
  const result: string[] = []
  for (let i = 0; i < unique.length; i++) {
    result.push(unique[i])
    if (i < unique.length - 1) {
      const a = fyStart(unique[i])
      const b = fyStart(unique[i + 1])
      const gap = b - a - 1
      if (gap > 0 && gap <= 10) {
        for (let s = a + 1; s < b; s++) {
          result.push(formatFyStart(s))
        }
      }
    }
  }
  return result
}

function plural(n: number, singular: string, pluralForm: string): string {
  return `${n} ${n === 1 ? singular : pluralForm}`
}

function buildSummary(
  years: YearRow[],
  issues: Issue[],
  events: NormalisedFiling[],
  invalidCount: number,
): StorySummary {
  const withAccounts = years.filter((r) => r.status === 'accounts')
  const first = withAccounts[0] ?? null
  const latest = withAccounts[withAccounts.length - 1] ?? null
  const lossYears = withAccounts
    .filter((r) => r.profitLakh !== null && r.profitLakh < 0)
    .map((r) => r.fy)
  const missingYears = years.filter((r) => r.status === 'missing').map((r) => r.fy)
  const highIssues = issues.filter((i) => i.severity === 'high')

  const incorporation = events.find((e) => e.kind === 'incorporation')
  const isPartYear =
    Boolean(incorporation) &&
    Boolean(first) &&
    incorporation!.financialYear === first!.fy &&
    Number(incorporation!.filed.slice(5, 7)) > 4
  const partYearFy = isPartYear && first ? first.fy : null

  const sentences: string[] = []
  if (!latest) {
    sentences.push('There are no accounts in this file, so revenue and profit cannot be shown.')
  } else {
    const opening = first
      ? first.profitLakh === null
        ? `Started in FY ${first.fy} without a stated profit figure`
        : first.profitLakh < 0
          ? `Started in FY ${first.fy} with a ${formatLakh(Math.abs(first.profitLakh))} loss`
          : `Started in FY ${first.fy} with ${formatLakh(first.profitLakh)} profit`
      : 'The company filed accounts'
    const partYearNote =
      isPartYear && incorporation
        ? ` (a part year: incorporated on ${formatShortDate(incorporation.filed)})`
        : ''
    const closing =
      latest.revenueLakh !== null
        ? `; revenue reached ${formatLakh(latest.revenueLakh)} in FY ${latest.fy}.`
        : `. Latest reported figures are for FY ${latest.fy}, but revenue is not stated for that year.`
    sentences.push(`${opening}${partYearNote}${closing}`)

    sentences.push(
      lossYears.length > 0
        ? `The company lost money in ${lossYears.length} of ${withAccounts.length} years with accounts: FY ${lossYears.join(', FY ')}.`
        : 'Profit stayed positive in every year with accounts.',
    )

    const changes = withAccounts
      .map((r) => ({ fy: r.fy, yoy: r.yoyRevenuePct }))
      .filter((c): c is { fy: string; yoy: number } => c.yoy !== null)
    const biggestJump = changes.reduce<{ fy: string; yoy: number } | null>(
      (best, c) => (!best || c.yoy > best.yoy ? c : best),
      null,
    )
    const biggestDrop = changes.reduce<{ fy: string; yoy: number } | null>(
      (best, c) => (!best || c.yoy < best.yoy ? c : best),
      null,
    )
    const hasNegativeYoy = changes.some((c) => c.yoy < -5)
    const hasPositiveYoy = changes.some((c) => c.yoy > 20)
    const jumpOffPartYear =
      biggestJump && partYearFy && biggestJump.fy === nextFy(partYearFy)
        ? ` (FY ${partYearFy} was a part year, so this jump is against a part-year base)`
        : ''

    if (hasNegativeYoy && hasPositiveYoy && biggestJump && biggestDrop) {
      sentences.push(
        `Growth was uneven: revenue jumped ${formatPct(biggestJump.yoy)} in FY ${biggestJump.fy}${jumpOffPartYear} and fell ${formatPct(Math.abs(biggestDrop.yoy))} in FY ${biggestDrop.fy}.`,
      )
    } else if (biggestJump && biggestJump.yoy >= 50) {
      sentences.push(
        `Revenue jumped ${formatPct(biggestJump.yoy)} in FY ${biggestJump.fy}${jumpOffPartYear}.`,
      )
    } else if (biggestJump && biggestJump.yoy > 0) {
      sentences.push(
        `Revenue grew by ${formatPct(biggestJump.yoy)} in FY ${biggestJump.fy}${jumpOffPartYear}.`,
      )
    } else if (biggestDrop && biggestDrop.yoy < 0) {
      sentences.push(
        `Revenue fell ${formatPct(Math.abs(biggestDrop.yoy))} in FY ${biggestDrop.fy}.`,
      )
    }
  }

  const issueCount = issues.length + invalidCount
  const highIssueCount = highIssues.length + invalidCount
  const otherCount = issueCount - highIssueCount

  if (issueCount > 0) {
    const parts: string[] = []
    if (highIssueCount > 0) {
      parts.push(plural(highIssueCount, 'high-priority item', 'high-priority items'))
    }
    if (otherCount > 0) {
      parts.push(plural(otherCount, 'other note', 'other notes'))
    }
    sentences.push(
      `${plural(issueCount, 'thing', 'things')} to check in the data: ${parts.join(' and ')}.`,
    )
  }

  return {
    firstFy: years[0]?.fy ?? null,
    lastFy: years[years.length - 1]?.fy ?? null,
    latestAccountsFy: latest?.fy ?? null,
    partYearFy,
    yearCount: years.length,
    latestRevenueLakh: latest?.revenueLakh ?? null,
    latestProfitLakh: latest?.profitLakh ?? null,
    lossYears,
    missingYears,
    issueCount,
    highIssueCount,
    sentences,
  }
}

function buildCapitalOwnership(filings: NormalisedFiling[]): CapitalOwnership {
  const inc = filings
    .filter((f) => f.kind === 'incorporation')
    .sort((a, b) => a.filed.localeCompare(b.filed) || a.uid.localeCompare(b.uid))[0] ?? null

  const incorporation = inc
    ? {
        date: inc.filed,
        capitalInr:
          typeof inc.fields.capital_inr === 'number' && Number.isFinite(inc.fields.capital_inr)
            ? inc.fields.capital_inr
            : null,
      }
    : null

  const allotments: CapitalAllotment[] = filings
    .filter((f) => f.kind === 'share-allotment')
    .sort((a, b) => a.filed.localeCompare(b.filed) || a.uid.localeCompare(b.uid))
    .map((f) => {
      const shares =
        typeof f.fields.shares === 'number' && Number.isFinite(f.fields.shares)
          ? f.fields.shares
          : null
      const raisedInr =
        typeof f.fields.raised_inr === 'number' && Number.isFinite(f.fields.raised_inr)
          ? f.fields.raised_inr
          : null
      return {
        id: f.id,
        date: f.filed,
        fy: f.financialYear,
        shares,
        raisedInr,
        perShareInr: computePerShareInr(raisedInr, shares),
      }
    })

  const raisedValues = allotments
    .map((a) => a.raisedInr)
    .filter((v): v is number => v !== null)
  const totalRaisedInr =
    raisedValues.length > 0 ? raisedValues.reduce((sum, v) => sum + v, 0) : null

  const shareholderTrail = filings
    .filter(
      (f) =>
        f.kind === 'annual-return' &&
        typeof f.fields.shareholders === 'number' &&
        Number.isFinite(f.fields.shareholders) &&
        Boolean(f.financialYear),
    )
    .sort((a, b) => a.filed.localeCompare(b.filed) || a.uid.localeCompare(b.uid))
    .map((f) => ({
      fy: f.financialYear!,
      count: f.fields.shareholders as number,
      id: f.id,
    }))

  return {
    incorporation,
    allotments,
    totalRaisedInr,
    shareholderTrail,
  }
}

export function buildStoryFromPayload(payload: FilingPayload, parseErrors: string[] = []): Story {
  const company =
    typeof payload.company === 'string' && payload.company.trim()
      ? payload.company.trim()
      : 'Company name not stated'
  const note = typeof payload.note === 'string' && payload.note.trim() ? payload.note.trim() : null
  const rawFilings = Array.isArray(payload.filings) ? payload.filings : []

  const { filings, invalidRecords } = normaliseFilings(rawFilings)
  const { accounts, issues, corrections } = resolveFilings(filings)

  const accountByFy = new Map<string, NormalisedFiling>()
  for (const filing of accounts) {
    if (filing.financialYear) accountByFy.set(filing.financialYear, filing)
  }

  const eventsByFy = new Map<string, NormalisedFiling[]>()
  for (const filing of filings) {
    if (!filing.financialYear || filing.kind === 'accounts') continue
    const list = eventsByFy.get(filing.financialYear) ?? []
    list.push(filing)
    eventsByFy.set(filing.financialYear, list)
  }

  const allFys = filings
    .map((f) => f.financialYear)
    .filter((fy): fy is string => Boolean(fy))
  const orderedFys = buildOrderedFys(allFys)

  const years: YearRow[] = orderedFys.map((fy) => {
    const filing = accountByFy.get(fy) ?? null
    const revenueLakh = filing?.revenueLakh ?? null
    const profitLakh = filing?.profitLakh ?? null
    const marginPct =
      revenueLakh !== null && profitLakh !== null && revenueLakh > 0
        ? roundTo((profitLakh / revenueLakh) * 100, 2)
        : null
    const correction = filing ? (corrections.get(filing.uid) ?? null) : null
    return {
      fy,
      status: filing ? 'accounts' : 'missing',
      filingId: filing?.id ?? null,
      revenueLakh,
      profitLakh,
      marginPct,
      yoyRevenuePct: null,
      correction,
      issueIds: issues.filter((i) => i.fy === fy).map((i) => i.id),
      events: eventsByFy.get(fy) ?? [],
      accountsFiling: filing,
    }
  })

  for (let i = 1; i < years.length; i++) {
    const prev = years[i - 1]
    const current = years[i]
    if (
      prev.status === 'accounts' &&
      current.status === 'accounts' &&
      prev.revenueLakh !== null &&
      current.revenueLakh !== null &&
      prev.revenueLakh > 0
    ) {
      current.yoyRevenuePct = roundTo(
        ((current.revenueLakh - prev.revenueLakh) / prev.revenueLakh) * 100,
        1,
      )
    }
  }

  return {
    company,
    note,
    years,
    issues,
    events: filings,
    invalidRecords,
    parseErrors,
    summary: buildSummary(years, issues, filings, invalidRecords.length),
    loans: summarizeLoans(filings),
    capitalOwnership: buildCapitalOwnership(filings),
    hasFilings: filings.length > 0 || invalidRecords.length > 0,
  }
}

export function buildStoryFromText(text: string): Story {
  const parsed = parseFilingsInput(text)
  if (!parsed.payload) {
    return {
      company: 'Company name not stated',
      note: null,
      years: [],
      issues: [],
      events: [],
      invalidRecords: [],
      parseErrors: parsed.errors,
      loans: {
        items: [],
        counts: { open: 0, repaid: 0, conflict: 0 },
        unmatchedCount: 0,
      },
      capitalOwnership: {
        incorporation: null,
        allotments: [],
        totalRaisedInr: null,
        shareholderTrail: [],
      },
      summary: {
        firstFy: null,
        lastFy: null,
        latestAccountsFy: null,
        partYearFy: null,
        yearCount: 0,
        latestRevenueLakh: null,
        latestProfitLakh: null,
        lossYears: [],
        missingYears: [],
        issueCount: 0,
        highIssueCount: 0,
        sentences: [],
      },
      hasFilings: false,
    }
  }
  return buildStoryFromPayload(parsed.payload, parsed.errors)
}
