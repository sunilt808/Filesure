import { formatLakh, formatPct, formatShortDate, roundTo } from './format'
import { resolveFilings } from './issues'
import { normaliseFilings } from './normalise'
import { parseFilingsInput } from './parse'
import type {
  FilingPayload,
  Issue,
  NormalisedFiling,
  Story,
  StorySummary,
  YearRow,
} from './types'

function nextFy(fy: string): string {
  const start = Number(fy.slice(0, 4)) + 1
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`
}

function fyRange(first: string, last: string): string[] {
  const fys: string[] = []
  let cursor = first
  let guard = 0
  while (cursor !== last && guard < 200) {
    fys.push(cursor)
    cursor = nextFy(cursor)
    guard++
  }
  fys.push(last)
  return fys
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
  const correctedYears = years.filter((r) => r.correction !== null)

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
    const incorporation = events.find((e) => /incorporat/i.test(e.form))
    const partYearNote =
      incorporation &&
      first &&
      incorporation.financialYear === first.fy &&
      Number(incorporation.filed.slice(5, 7)) > 4
        ? ` (a part year: incorporated on ${formatShortDate(incorporation.filed)})`
        : ''
    sentences.push(
      `${opening}${partYearNote}; revenue reached ${formatLakh(latest.revenueLakh)} in FY ${latest.fy}.`,
    )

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
    const growthParts: string[] = []
    if (biggestJump) {
      growthParts.push(`revenue jumped ${formatPct(biggestJump.yoy)} in FY ${biggestJump.fy}`)
    }
    if (biggestDrop && biggestDrop.yoy < 0) {
      growthParts.push(`fell ${formatPct(Math.abs(biggestDrop.yoy))} in FY ${biggestDrop.fy}`)
    }
    if (growthParts.length > 0) {
      sentences.push(`Growth was uneven: ${growthParts.join(' and ')}.`)
    }
  }

  const flaggedMissingYears = issues
    .filter((i) => i.id.startsWith('missing-accounts-') && i.fy)
    .map((i) => i.fy!)
  const checks: string[] = []
  if (flaggedMissingYears.length > 0) {
    checks.push(
      `${flaggedMissingYears.length} ${flaggedMissingYears.length === 1 ? 'year' : 'years'} of accounts ${flaggedMissingYears.length === 1 ? 'is' : 'are'} missing (FY ${flaggedMissingYears.join(', FY ')})`,
    )
  }
  if (correctedYears.length > 0) {
    checks.push(
      `${correctedYears.length} ${correctedYears.length === 1 ? "year's unit looks" : "years' units look"} wrong and was corrected`,
    )
  }
  if (highIssues.length > 0) {
    checks.push(`${highIssues.length} high-priority item${highIssues.length === 1 ? '' : 's'} to check`)
  }
  if (invalidCount > 0) {
    checks.push(`${invalidCount} record${invalidCount === 1 ? '' : 's'} could not be placed`)
  }
  const totalChecks = issues.length + invalidCount
  sentences.push(
    checks.length > 0
      ? `${totalChecks} thing${totalChecks === 1 ? '' : 's'} to check in the data: ${checks.join('; ')}.`
      : `${totalChecks} data note${totalChecks === 1 ? '' : 's'} below.`,
  )

  return {
    firstFy: years[0]?.fy ?? null,
    lastFy: years[years.length - 1]?.fy ?? null,
    latestAccountsFy: latest?.fy ?? null,
    yearCount: years.length,
    latestRevenueLakh: latest?.revenueLakh ?? null,
    latestProfitLakh: latest?.profitLakh ?? null,
    lossYears,
    missingYears,
    issueCount: totalChecks,
    sentences,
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
    if (!filing.financialYear || /account/i.test(filing.form)) continue
    const list = eventsByFy.get(filing.financialYear) ?? []
    list.push(filing)
    eventsByFy.set(filing.financialYear, list)
  }

  const allFys = filings
    .map((f) => f.financialYear)
    .filter((fy): fy is string => Boolean(fy))
    .sort()
  const firstFy = allFys[0] ?? null
  const lastFy = allFys[allFys.length - 1] ?? null
  const orderedFys = firstFy && lastFy ? fyRange(firstFy, lastFy) : []

  const years: YearRow[] = orderedFys.map((fy) => {
    const filing = accountByFy.get(fy) ?? null
    const revenueLakh = filing?.revenueLakh ?? null
    const profitLakh = filing?.profitLakh ?? null
    const marginPct =
      revenueLakh !== null && profitLakh !== null && revenueLakh > 0
        ? roundTo((profitLakh / revenueLakh) * 100, 2)
        : null
    const correction = filing ? (corrections.get(filing.id) ?? null) : null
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
      summary: {
        firstFy: null,
        lastFy: null,
        latestAccountsFy: null,
        yearCount: 0,
        latestRevenueLakh: null,
        latestProfitLakh: null,
        lossYears: [],
        missingYears: [],
        issueCount: 0,
        sentences: [],
      },
      hasFilings: false,
    }
  }
  return buildStoryFromPayload(parsed.payload, parsed.errors)
}
