import { formatInrCompact, formatLakh, formatShortDate, formatSignedLakh } from './format'
import { pairLoans } from './loans'
import { CANONICAL_UNITS, convertToLakh, isAccountsFiling } from './normalise'
import type { Issue, IssueSeverity, NormalisedFiling, UnitCorrection } from './types'

const OUTLIER_RATIO = 20
const NEIGHBOUR_BAND = 2

export interface Resolution {
  accounts: NormalisedFiling[]
  issues: Issue[]
  corrections: Map<string, UnitCorrection>
}

function fyStart(fy: string): number {
  return Number(fy.slice(0, 4))
}

function formatFyStart(start: number): string {
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`
}

function nextFy(fy: string): string {
  return formatFyStart(fyStart(fy) + 1)
}

function prevFy(fy: string): string {
  return formatFyStart(fyStart(fy) - 1)
}

function formatIdSample(ids: string[], max = 10): string {
  if (ids.length <= max) return ids.join(', ')
  return `${ids.slice(0, max).join(', ')}, ... and ${ids.length - max} more`
}

export function hasRevisionNote(note: string | null): boolean {
  return Boolean(note && !/\bnot\s+revised\b/i.test(note) && /\brevis(ed|ion)\b/i.test(note))
}

function sameDetails(a: NormalisedFiling, b: NormalisedFiling): boolean {
  return (
    a.form === b.form &&
    a.financialYear === b.financialYear &&
    a.unit === b.unit &&
    a.revenueRaw === b.revenueRaw &&
    a.profitRaw === b.profitRaw &&
    a.filed === b.filed &&
    a.note === b.note
  )
}

function dedupeById(filings: NormalisedFiling[]): {
  unique: NormalisedFiling[]
  issues: Issue[]
} {
  const groups = new Map<string, NormalisedFiling[]>()
  for (const filing of filings) {
    const group = groups.get(filing.id) ?? []
    group.push(filing)
    groups.set(filing.id, group)
  }

  const unique: NormalisedFiling[] = []
  const issues: Issue[] = []

  for (const [id, group] of groups) {
    if (group.length === 1) {
      unique.push(group[0])
      continue
    }
    const allSame = group.every((f) => sameDetails(f, group[0]))
    if (!allSame) {
      unique.push(...group)
      issues.push({
        id: `duplicate-conflict-${id}-${group[0].uid}`,
        severity: 'medium',
        fy: group[0].financialYear,
        filingIds: [id],
        message: `Filing ID ${id} appears ${group.length} times with different details.`,
        handling: 'Kept all copies as filed so nothing is silently dropped.',
      })
      continue
    }
    const canonical =
      group.find((f) => f.dateFormat === 'ISO') ??
      [...group].sort((a, b) => a.filed.localeCompare(b.filed))[0]
    unique.push(canonical)
    const formats = new Set(group.map((f) => f.dateFormat).filter(Boolean))
    const dateNote =
      formats.size > 1
        ? ` with different date formats (${group.map((f) => f.filedRaw).join(' and ')})`
        : ''
    issues.push({
      id: `duplicate-${id}-${canonical.uid}`,
      severity: 'low',
      fy: canonical.financialYear,
      filingIds: [id],
      message: `Filing ${id} appears ${group.length} times${dateNote}.`,
      handling: 'Counted once; every copy stays in "All filings as filed".',
    })
  }

  return { unique, issues }
}

interface PendingRevision {
  issueId: string
  fy: string
  winnerUid: string
  loserUids: string[]
  mode: 'single-revised' | 'multi-revised' | 'conflict'
}

function resolveAccountsByFy(
  filings: NormalisedFiling[],
): { accounts: NormalisedFiling[]; issues: Issue[]; pendingRevisions: PendingRevision[] } {
  const groups = new Map<string, NormalisedFiling[]>()
  for (const filing of filings) {
    if (!isAccountsFiling(filing) || !filing.financialYear) continue
    const group = groups.get(filing.financialYear) ?? []
    group.push(filing)
    groups.set(filing.financialYear, group)
  }

  const accounts: NormalisedFiling[] = []
  const issues: Issue[] = []
  const pendingRevisions: PendingRevision[] = []

  for (const [fy, group] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (group.length === 1) {
      accounts.push(group[0])
      continue
    }

    const revised = group.filter((f) => hasRevisionNote(f.note))
    let winner: NormalisedFiling
    if (revised.length === 1) {
      winner = revised[0]
      const originals = group.filter((f) => f.uid !== winner.uid)
      const issueId = `revision-${fy}`
      issues.push({
        id: issueId,
        severity: 'medium',
        fy,
        filingIds: group.map((f) => f.id),
        message: `FY ${fy} was filed twice: ${originals.map((f) => f.id).join(', ')} and revised ${winner.id}.`,
        handling: '',
      })
      pendingRevisions.push({
        issueId,
        fy,
        winnerUid: winner.uid,
        loserUids: originals.map((f) => f.uid),
        mode: 'single-revised',
      })
    } else if (revised.length >= 2) {
      winner = [...revised].sort((a, b) => a.filed.localeCompare(b.filed) || a.uid.localeCompare(b.uid))[revised.length - 1]
      const others = group.filter((f) => f.uid !== winner.uid)
      const issueId = `revision-${fy}`
      issues.push({
        id: issueId,
        severity: 'medium',
        fy,
        filingIds: group.map((f) => f.id),
        message: `FY ${fy} has ${group.length} accounts filings with more than one marked Revised (${revised.map((f) => f.id).join(', ')}) — used the latest filed (${winner.id}).`,
        handling: '',
      })
      pendingRevisions.push({
        issueId,
        fy,
        winnerUid: winner.uid,
        loserUids: others.map((f) => f.uid),
        mode: 'multi-revised',
      })
    } else {
      winner = [...group].sort((a, b) => a.filed.localeCompare(b.filed) || a.uid.localeCompare(b.uid))[group.length - 1]
      const others = group.filter((f) => f.uid !== winner.uid)
      const sameNumbers = group.every(
        (f) => f.revenueLakh === group[0].revenueLakh && f.profitLakh === group[0].profitLakh,
      )
      if (sameNumbers && (group[0].revenueLakh !== null || group[0].profitLakh !== null)) {
        issues.push({
          id: `refile-${fy}`,
          severity: 'low',
          fy,
          filingIds: group.map((f) => f.id),
          message: `FY ${fy} accounts appear in ${group.length} filings with identical figures (${formatIdSample(group.map((f) => f.id))}).`,
          handling: `Used the latest filed (${winner.id}: ${formatLakh(winner.revenueLakh)} revenue, ${formatLakh(winner.profitLakh)} profit); figures are identical across copies.`,
        })
      } else {
        const issueId = `conflict-${fy}`
        issues.push({
          id: issueId,
          severity: 'high',
          fy,
          filingIds: group.map((f) => f.id),
          message: `FY ${fy} has ${group.length} different accounts filings (${formatIdSample(group.map((f) => f.id))}) with no "Revised" note.`,
          handling: '',
        })
        pendingRevisions.push({
          issueId,
          fy,
          winnerUid: winner.uid,
          loserUids: others.map((f) => f.uid),
          mode: 'conflict',
        })
      }
    }
    accounts.push(winner)
  }

  return { accounts, issues, pendingRevisions }
}

function finalizeRevisionIssues(
  issues: Issue[],
  pendingRevisions: PendingRevision[],
  allFilings: NormalisedFiling[],
  finalAccounts: NormalisedFiling[],
): void {
  const byUid = new Map<string, NormalisedFiling>(allFilings.map((f) => [f.uid, f]))
  const finalByUid = new Map<string, NormalisedFiling>(finalAccounts.map((f) => [f.uid, f]))

  for (const rev of pendingRevisions) {
    const issue = issues.find((i) => i.id === rev.issueId)
    const winner = finalByUid.get(rev.winnerUid) ?? byUid.get(rev.winnerUid)
    if (!issue || !winner) continue

    const losers = rev.loserUids
      .map((uid) => finalByUid.get(uid) ?? byUid.get(uid))
      .filter((f): f is NormalisedFiling => Boolean(f))

    if (rev.mode === 'single-revised') {
      const deltas: string[] = []
      for (const original of losers) {
        if (original.revenueLakh !== null && winner.revenueLakh !== null) {
          deltas.push(`${formatSignedLakh(winner.revenueLakh - original.revenueLakh)} revenue`)
        }
        if (original.profitLakh !== null && winner.profitLakh !== null) {
          deltas.push(`${formatSignedLakh(winner.profitLakh - original.profitLakh)} profit`)
        }
      }
      issue.handling = `Used the revised ${winner.id} (${formatLakh(winner.revenueLakh)} revenue, ${formatLakh(winner.profitLakh)} profit); the earlier filing is not counted${deltas.length ? ` — change: ${deltas.join(', ')}` : ''}.`
    } else if (rev.mode === 'multi-revised') {
      issue.handling = `Used the latest revised ${winner.id} (${formatLakh(winner.revenueLakh)} revenue, ${formatLakh(winner.profitLakh)} profit). Confirm against MCA records.`
    } else {
      issue.handling = `Used the latest filed (${winner.id}: ${formatLakh(winner.revenueLakh)} revenue, ${formatLakh(winner.profitLakh)} profit), but this year's figures are uncertain.`
    }
  }
}

function correctUnitOutliers(
  accounts: NormalisedFiling[],
): { accounts: NormalisedFiling[]; issues: Issue[]; corrections: Map<string, UnitCorrection> } {
  const sorted = [...accounts].sort((a, b) => (a.financialYear ?? '').localeCompare(b.financialYear ?? ''))
  const issues: Issue[] = []
  const corrections = new Map<string, UnitCorrection>()

  const interiorSuspectUids = new Set<string>()
  for (let i = 1; i < sorted.length - 1; i++) {
    const prev = sorted[i - 1]
    const candidate = sorted[i]
    const next = sorted[i + 1]

    if (
      prev.revenueLakh === null ||
      next.revenueLakh === null ||
      candidate.revenueLakh === null ||
      candidate.revenueRaw === null ||
      prev.revenueLakh <= 0 ||
      next.revenueLakh <= 0 ||
      candidate.revenueLakh <= 0
    ) {
      continue
    }

    const highNeighbour = Math.max(prev.revenueLakh, next.revenueLakh)
    if (candidate.revenueLakh > highNeighbour * OUTLIER_RATIO) {
      interiorSuspectUids.add(candidate.uid)
      issues.push({
        id: `suspected-unit-${candidate.uid}`,
        severity: 'high',
        fy: candidate.financialYear,
        filingIds: [candidate.id],
        message: `FY ${candidate.financialYear} (${candidate.id}) reports ${formatLakh(candidate.revenueLakh)}, which is over ${OUTLIER_RATIO}× larger than neighbouring account years.`,
        handling: `Suspected unit mismatch on ${candidate.id} (${formatLakh(candidate.revenueLakh)} vs neighbouring years) — NOT auto-corrected; check the PDF before relying on this year's change %.`,
      })
      continue
    }

    if (
      candidate.revenueLakh >= prev.revenueLakh / OUTLIER_RATIO ||
      candidate.revenueLakh >= next.revenueLakh / OUTLIER_RATIO
    ) {
      continue
    }

    const low = Math.min(prev.revenueLakh, next.revenueLakh)
    const high = Math.max(prev.revenueLakh, next.revenueLakh)
    const fits = CANONICAL_UNITS.filter((unit) => {
      if (unit === candidate.unit) return false
      const altRevenue = convertToLakh(candidate.revenueRaw!, unit)
      return (
        altRevenue !== null &&
        altRevenue >= low / NEIGHBOUR_BAND &&
        altRevenue <= high * NEIGHBOUR_BAND
      )
    })

    if (fits.length !== 1) {
      interiorSuspectUids.add(candidate.uid)
      issues.push({
        id: `suspected-unit-${candidate.uid}`,
        severity: 'high',
        fy: candidate.financialYear,
        filingIds: [candidate.id],
        message: `FY ${candidate.financialYear} (${candidate.id}) reports ${formatLakh(candidate.revenueLakh)}, over ${OUTLIER_RATIO}× smaller than neighbouring account years (${formatLakh(prev.revenueLakh)} and ${formatLakh(next.revenueLakh)}), with no unique unit fit.`,
        handling: `Suspected unit mismatch on ${candidate.id} (${formatLakh(candidate.revenueLakh)} vs neighbouring years) — NOT auto-corrected; check the PDF before relying on this year's change %.`,
      })
      continue
    }
    const toUnit = fits[0]
    const correctedRevenueLakh = convertToLakh(candidate.revenueRaw, toUnit)!
    const correctedProfitLakh =
      candidate.profitRaw !== null ? convertToLakh(candidate.profitRaw, toUnit) : null

    const corrected: NormalisedFiling = {
      ...candidate,
      unit: toUnit,
      revenueLakh: correctedRevenueLakh,
      profitLakh: correctedProfitLakh,
    }
    sorted[i] = corrected
    corrections.set(candidate.uid, {
      fromUnit: candidate.unit ?? 'unknown',
      toUnit,
      filedRevenue: candidate.revenueRaw,
      filedProfit: candidate.profitRaw,
      filedRevenueLakh: candidate.revenueLakh,
      filedProfitLakh: candidate.profitLakh,
      correctedRevenueLakh,
      correctedProfitLakh,
    })

    issues.push({
      id: `unit-outlier-${candidate.uid}`,
      severity: 'high',
      fy: candidate.financialYear,
      filingIds: [candidate.id],
      message: `FY ${candidate.financialYear} (${candidate.id}) reports ${formatLakh(candidate.revenueRaw, 2)} as "${candidate.unit}", but the neighbouring account years are ${formatLakh(prev.revenueLakh)} (FY ${prev.financialYear}) and ${formatLakh(next.revenueLakh)} (FY ${next.financialYear}) — over ${OUTLIER_RATIO}× larger.`,
      handling: `Read as "${toUnit}" (${formatLakh(correctedRevenueLakh)} revenue, ${formatLakh(correctedProfitLakh)} profit) using a general unit-outlier rule. Marked on the chart and in the table; the figures as filed are still shown.`,
    })
  }

  // Interim P1.9 guard: warn (without mutating) on endpoint unit anomalies,
  // comparing against non-suspect positive neighbours so healthy endpoints aren't blamed.
  if (sorted.length >= 2) {
    const endpoints = [0, sorted.length - 1]
    for (const idx of endpoints) {
      const candidate = sorted[idx]
      if (candidate.revenueLakh === null || candidate.revenueLakh <= 0) continue
      const peers = sorted
        .filter((n, j) => j !== idx && !interiorSuspectUids.has(n.uid) && n.revenueLakh !== null && n.revenueLakh > 0)
        .sort((a, b) => Math.abs(sorted.indexOf(a) - idx) - Math.abs(sorted.indexOf(b) - idx))
      const neighbour = peers[0]
      if (!neighbour || neighbour.revenueLakh === null) continue
      const ratio = Math.max(
        neighbour.revenueLakh / candidate.revenueLakh,
        candidate.revenueLakh / neighbour.revenueLakh,
      )
      if (ratio >= OUTLIER_RATIO) {
        issues.push({
          id: `suspected-unit-${candidate.uid}`,
          severity: 'high',
          fy: candidate.financialYear,
          filingIds: [candidate.id],
          message: `FY ${candidate.financialYear} (${candidate.id}) reports ${formatLakh(candidate.revenueLakh)}, which differs by over ${OUTLIER_RATIO}× from FY ${neighbour.financialYear} (${formatLakh(neighbour.revenueLakh)}).`,
          handling: `Suspected unit mismatch on ${candidate.id} (${formatLakh(candidate.revenueLakh)} vs neighbouring years) — NOT auto-corrected; check the PDF before relying on this year's change %.`,
        })
      }
    }
  }

  return { accounts: sorted, issues, corrections }
}

function detectMissingYears(
  accounts: NormalisedFiling[],
  unplacedAccountsFys: Set<string> = new Set(),
): Issue[] {
  const accountFys = accounts.map((f) => f.financialYear).filter((fy): fy is string => Boolean(fy))
  const fys = [...new Set(accountFys)].sort((a, b) => fyStart(a) - fyStart(b))
  if (fys.length < 2) return []

  const issues: Issue[] = []
  const smallMissing: string[] = []

  for (let i = 0; i < fys.length - 1; i++) {
    const startA = fyStart(fys[i])
    const startB = fyStart(fys[i + 1])
    const gap = startB - startA - 1
    if (gap <= 0) continue

    if (gap > 10) {
      const gapStart = nextFy(fys[i])
      const gapEnd = prevFy(fys[i + 1])
      issues.push({
        id: `missing-accounts-${gapStart}-${gapEnd}`,
        severity: 'high',
        fy: fys[i + 1],
        filingIds: [],
        message: `No accounts filings found for ${gap} consecutive years (${gapStart} to ${gapEnd}).`,
        handling: 'Large gap between filings (may be outside this dataset window); shown without phantom year rows or estimates.',
      })
    } else {
      for (let s = startA + 1; s < startB; s++) {
        const missingFy = formatFyStart(s)
        if (!unplacedAccountsFys.has(missingFy)) {
          smallMissing.push(missingFy)
        }
      }
    }
  }

  // Group consecutive small missing FYs into runs
  let run: string[] = []
  const flushRun = () => {
    if (run.length === 0) return
    if (run.length === 1) {
      const fy = run[0]
      issues.push({
        id: `missing-accounts-${fy}`,
        severity: 'high',
        fy,
        filingIds: [],
        message: `No accounts filed for FY ${fy}.`,
        handling: 'Shown as a labelled gap, with no estimate and no year-on-year change for the year after it.',
      })
    } else {
      const first = run[0]
      const last = run[run.length - 1]
      issues.push({
        id: `missing-accounts-${first}-${last}`,
        severity: 'high',
        fy: first,
        fyList: [...run],
        filingIds: [],
        message: `No accounts filings found for ${run.length} consecutive years (${first} to ${last}).`,
        handling: 'Shown as a labelled gap, with no estimate and no year-on-year change for the year after it.',
      })
    }
    run = []
  }

  for (const fy of smallMissing) {
    if (run.length === 0 || fyStart(fy) === fyStart(run[run.length - 1]) + 1) {
      run.push(fy)
    } else {
      flushRun()
      run.push(fy)
    }
  }
  flushRun()

  return issues
}

export function detectLoanConflicts(filings: NormalisedFiling[]): Issue[] {
  const issues: Issue[] = []
  const { pairs, unmatchedRepayments } = pairLoans(filings)

  for (const pair of pairs) {
    if (!pair.conflict || !pair.repayment) continue
    const reg = pair.registration
    const rep = pair.repayment
    const amountInr =
      typeof rep.fields.amount_inr === 'number' && Number.isFinite(rep.fields.amount_inr)
        ? rep.fields.amount_inr
        : typeof reg.fields.amount_inr === 'number' && Number.isFinite(reg.fields.amount_inr)
          ? reg.fields.amount_inr
          : null
    const lender =
      typeof rep.fields.lender === 'string' && rep.fields.lender.trim()
        ? rep.fields.lender.trim()
        : typeof reg.fields.lender === 'string' && reg.fields.lender.trim()
          ? reg.fields.lender.trim()
          : 'lender not stated'
    const amountText = amountInr !== null ? ` (${formatInrCompact(amountInr)})` : ''
    issues.push({
      id: `loan-conflict-${reg.uid}-${rep.uid}`,
      severity: 'high',
      fy: rep.financialYear,
      filingIds: [reg.id, rep.id],
      message: `${rep.id} (loan repayment${amountText}, ${lender}) is dated ${formatShortDate(rep.filed)} — before ${reg.id} (loan registered ${formatShortDate(reg.filed)}) for the same lender and amount.`,
      handling: 'Both dates kept exactly as filed; we do not claim when the loan was repaid. Check charge creation (CHG-1) and satisfaction (CHG-4) dates on MCA.',
    })
  }

  if (unmatchedRepayments.length > 0) {
    const orphanFys = [
      ...new Set(
        unmatchedRepayments
          .map((r) => r.financialYear)
          .filter((fy): fy is string => Boolean(fy)),
      ),
    ]
    issues.push({
      id: 'loan-orphan-repayment',
      severity: 'medium',
      fy: orphanFys[0] ?? null,
      fyList: orphanFys,
      filingIds: unmatchedRepayments.map((r) => r.id),
      message: `${unmatchedRepayments.length} repayment${unmatchedRepayments.length === 1 ? '' : 's'} found (${formatIdSample(unmatchedRepayments.map((r) => r.id))}) without a matching earlier loan registration in this file.`,
      handling: 'May be a partial repayment, a different charge amount, or a lender-name variation — verify against CHG register.',
    })
  }

  return issues
}

function detectValidationIssues(filings: NormalisedFiling[]): Issue[] {
  const groups = new Map<string, { filings: NormalisedFiling[]; samples: Set<string> }>()
  for (const filing of filings) {
    if (filing.validationErrors.length === 0) continue
    const categories = filing.validationErrors.map((err) => {
      const match = /"([^"]+)"/.exec(err)
      if (match) {
        return { cat: err.replace(/"[^"]+"/g, '').trim(), sample: match[1] }
      }
      return { cat: err, sample: null }
    })
    const sig = [...new Set(categories.map((c) => c.cat))].sort().join(' | ')
    const entry = groups.get(sig) ?? { filings: [], samples: new Set<string>() }
    entry.filings.push(filing)
    for (const c of categories) {
      if (c.sample && entry.samples.size < 3) entry.samples.add(c.sample)
    }
    groups.set(sig, entry)
  }

  const issues: Issue[] = []
  let groupIdx = 0
  for (const [sig, entry] of groups) {
    groupIdx += 1
    const group = entry.filings
    const serious = /revenue|profit|unit|year|date|form/i.test(sig)
    const severity: IssueSeverity = serious ? 'medium' : 'low'
    const handling =
      'Review the listed fields against the original MCA PDF. Nothing is converted to zero to hide a problem; records with an unreadable filing ID, financial year, or filing date are moved to Unplaced records.'

    if (group.length === 1) {
      const filing = group[0]
      issues.push({
        id: `validation-${filing.uid}`,
        severity,
        fy: filing.financialYear,
        filingIds: [filing.id],
        message: `Filing ${filing.id}: ${filing.validationErrors.join('; ')}.`,
        handling,
      })
    } else {
      const exampleText =
        entry.samples.size > 0 ? ` (e.g. ${[...entry.samples].map((s) => `"${s}"`).join(', ')})` : ''
      issues.push({
        id: `validation-group-${groupIdx}`,
        severity,
        fy: group[0].financialYear,
        filingIds: group.map((f) => f.id),
        message: `${group.length} filings have ${sig}${exampleText}: ${formatIdSample(group.map((f) => f.id), 5)}.`,
        handling,
      })
    }
  }
  return issues
}

function detectContextIssues(
  filings: NormalisedFiling[],
  accounts: NormalisedFiling[],
): Issue[] {
  const issues: Issue[] = []

  const units = [
    ...new Set(accounts.map((f) => f.declaredUnit).filter((u): u is string => Boolean(u))),
  ]
  if (units.length > 1) {
    issues.push({
      id: 'mixed-units',
      severity: 'low',
      fy: null,
      filingIds: accounts.map((f) => f.id),
      message: `Accounts are filed in mixed units (${units.join(', ')}).`,
      handling: 'Converted every figure to ₹ lakh using each filing\'s declared unit; 100 lakh = 1 crore.',
    })
  }

  const nonIso = filings.filter((f) => f.dateFormat === 'DD/MM/YYYY')
  if (nonIso.length > 0 && filings.some((f) => f.dateFormat === 'ISO')) {
    issues.push({
      id: 'date-formats',
      severity: 'low',
      fy: nonIso[0].financialYear,
      filingIds: nonIso.map((f) => f.id),
      message: `Most filing dates use YYYY-MM-DD, but ${formatIdSample(nonIso.map((f) => f.id))} ${nonIso.length === 1 ? 'uses' : 'use'} DD/MM/YYYY.`,
      handling: 'Parsed both date formats; anything else is reported as an invalid date.',
    })
  }

  const inputOrders = filings.map((f) => f.inputOrder)
  const outOfOrder = inputOrders.some((order, i) => i > 0 && order < inputOrders[i - 1])
  if (outOfOrder) {
    issues.push({
      id: 'out-of-order',
      severity: 'low',
      fy: null,
      filingIds: [],
      message: 'The records were not in date or ID order.',
      handling: 'Sorted all filings by parsed filing date for the timeline.',
    })
  }

  const accountFys = accounts.map((f) => f.financialYear).filter((fy): fy is string => Boolean(fy))
  const returns = filings.filter((f) => f.kind === 'annual-return' && f.financialYear)
  const explicitReturns = returns.filter((f) => !f.fyDerived)
  const derivedReturns = returns.filter((f) => f.fyDerived)
  const explicitReturnFys = [...new Set(explicitReturns.map((f) => f.financialYear!))].sort()
  // Cover every year in the accounts span, including years with no accounts.
  const startYears = accountFys.map((fy) => Number(fy.slice(0, 4)))
  const first = Math.min(...startYears)
  const span = startYears.length ? Math.min(Math.max(...startYears) - first + 1, 100) : 0
  const spanFys = Array.from(
    { length: span },
    (_, i) => `${first + i}-${String((first + i + 1) % 100).padStart(2, '0')}`,
  )
  const withoutExplicitReturns = spanFys.filter((fy) => !explicitReturnFys.includes(fy))

  if (returns.length > 0 && withoutExplicitReturns.length > 0) {
    const derivedNote =
      derivedReturns.length > 0
        ? `; ${derivedReturns.length} return(s) had no stated FY and were placed by filing date (${formatIdSample(derivedReturns.map((f) => f.id))})`
        : ''
    const explicitPart =
      explicitReturnFys.length > 0
        ? `Annual returns with stated FY are in this file only for FY ${explicitReturnFys.join(', FY ')}; no annual return with an explicit FY label found for FY ${withoutExplicitReturns.join(', FY ')}${derivedNote}.`
        : `${derivedReturns.length} annual return(s) had no stated FY and were placed by filing date (${formatIdSample(derivedReturns.map((f) => f.id))}) — verify which FY they cover.`
    issues.push({
      id: 'annual-return-coverage',
      severity: 'low',
      fy: null,
      filingIds: returns.map((f) => f.id),
      message: explicitPart,
      handling: 'Listed as "not in this file", not as a missing filing — this may be a trimmed sample.',
    })
  }

  const derivedAccounts = accounts.filter((f) => f.fyDerived)
  if (derivedAccounts.length > 0) {
    issues.push({
      id: 'derived-fy-note',
      severity: 'medium',
      fy: derivedAccounts[0].financialYear,
      filingIds: derivedAccounts.map((f) => f.id),
      message: `Financial year was missing on ${derivedAccounts.length} accounts filing${derivedAccounts.length === 1 ? '' : 's'} (${formatIdSample(derivedAccounts.map((f) => f.id))}).`,
      handling: 'financial_year was missing or unreadable on these accounts filings. FY was estimated from filing date assuming a 31 March year-end (a filing in FY Y is treated as accounts for FY Y−1) — verify against the actual balance sheet.',
    })
  }

  return issues
}

export function resolveFilings(
  filings: NormalisedFiling[],
  unplacedAccountsFys: Set<string> = new Set(),
): Resolution {
  const { unique, issues: duplicateIssues } = dedupeById(filings)
  const { accounts: rawAccounts, issues: revisionIssues, pendingRevisions } = resolveAccountsByFy(unique)
  const { accounts, issues: outlierIssues, corrections } = correctUnitOutliers(rawAccounts)

  finalizeRevisionIssues(revisionIssues, pendingRevisions, unique, accounts)

  const issues = [
    ...duplicateIssues,
    ...revisionIssues,
    ...outlierIssues,
    ...detectMissingYears(accounts, unplacedAccountsFys),
    ...detectLoanConflicts(unique),
    ...detectValidationIssues(unique),
    ...detectContextIssues(filings, accounts),
  ]

  const priority: Record<IssueSeverity, number> = { high: 0, medium: 1, low: 2 }
  issues.sort((a, b) => {
    const bySeverity = priority[a.severity] - priority[b.severity]
    if (bySeverity !== 0) return bySeverity
    if (a.fy && b.fy) return a.fy.localeCompare(b.fy)
    if (a.fy) return -1
    if (b.fy) return 1
    return a.id.localeCompare(b.id)
  })

  return { accounts, issues, corrections }
}
