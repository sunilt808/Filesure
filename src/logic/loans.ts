import { formatInrCompact } from './format'
import { readDisplayNumber } from './view'
import type { LoanStatus, LoanStatusSummary, LoanSummaryItem, NormalisedFiling } from './types'

export type { LoanStatus }

export interface LoanPair {
  registration: NormalisedFiling
  repayment: NormalisedFiling | null
  repayments: NormalisedFiling[]
  partial: boolean
  conflict: boolean
  reason: string
}

export interface LoanPairResult {
  registrations: NormalisedFiling[]
  pairs: LoanPair[]
  unmatchedRepayments: NormalisedFiling[]
}

export function normalizeLender(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[.,]/g, ' ')
    .replace(/\b(private|pvt|limited|ltd|corporation|corp|inc)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function readAmountInr(filing: NormalisedFiling): number | null {
  return readDisplayNumber(filing.fields.amount_inr)
}

export function pairLoans(filings: NormalisedFiling[]): LoanPairResult {
  const loans = filings
    .filter(
      (f) =>
        (f.kind === 'loan-registered' || f.kind === 'loan-repaid') &&
        Boolean(f.filed),
    )
    .sort((a, b) => a.filed.localeCompare(b.filed) || a.uid.localeCompare(b.uid))

  const registrations = loans.filter((f) => f.kind === 'loan-registered')
  const groups = new Map<string, NormalisedFiling[]>()

  for (const loan of loans) {
    const lenderKey = normalizeLender(loan.fields.lender) || '__missing__'
    const list = groups.get(lenderKey) ?? []
    list.push(loan)
    groups.set(lenderKey, list)
  }

  const pairs: LoanPair[] = []
  const unmatchedRepayments: NormalisedFiling[] = []

  for (const group of groups.values()) {
    const regs = group.filter((f) => f.kind === 'loan-registered')
    const repays = group.filter((f) => f.kind === 'loan-repaid')

    interface OpenLot {
      reg: NormalisedFiling
      principal: number | null
      remaining: number | null
      repayments: NormalisedFiling[]
      conflict: boolean
      reason: string
    }

    const lots: OpenLot[] = regs.map((reg) => {
      const amt = readAmountInr(reg)
      return {
        reg,
        principal: amt,
        remaining: amt,
        repayments: [],
        conflict: false,
        reason: '',
      }
    })

    for (const rep of repays) {
      const repAmt = readAmountInr(rep)

      // 1. Exact remaining amount match on or before repayment date (FIFO)
      const exactPrior = lots.find(
        (lot) =>
          !lot.conflict &&
          lot.reg.filed <= rep.filed &&
          (lot.remaining === null
            ? lot.repayments.length === 0 && repAmt === null
            : repAmt !== null && Math.abs(lot.remaining - repAmt) < 0.01 && lot.remaining > 0),
      )
      if (exactPrior) {
        exactPrior.repayments.push(rep)
        if (exactPrior.remaining !== null && repAmt !== null) {
          exactPrior.remaining = Math.max(0, exactPrior.remaining - repAmt)
        }
        continue
      }

      // 2. Partial repayment against an open prior registration (FIFO)
      const partialPrior =
        repAmt !== null && repAmt > 0
          ? lots.find(
              (lot) =>
                !lot.conflict &&
                lot.reg.filed <= rep.filed &&
                lot.remaining !== null &&
                lot.remaining > repAmt,
            )
          : undefined
      if (partialPrior && partialPrior.remaining !== null && repAmt !== null) {
        partialPrior.repayments.push(rep)
        partialPrior.remaining = partialPrior.remaining - repAmt
        continue
      }

      // 3. Look ahead for nearest future unmatched registration with matching amount
      const futureMatch = lots.find(
        (lot) =>
          lot.repayments.length === 0 &&
          lot.reg.filed > rep.filed &&
          (lot.principal === repAmt || (lot.principal === null && repAmt === null)),
      )
      if (futureMatch) {
        futureMatch.repayments.push(rep)
        futureMatch.conflict = true
        futureMatch.reason =
          'Repayment is dated before loan registration for the same lender and amount.'
        continue
      }

      unmatchedRepayments.push(rep)
    }

    for (const lot of lots) {
      const isPartial =
        !lot.conflict &&
        lot.repayments.length > 0 &&
        lot.remaining !== null &&
        lot.remaining > 0.01
      pairs.push({
        registration: lot.reg,
        repayment: lot.repayments[lot.repayments.length - 1] ?? null,
        repayments: lot.repayments,
        partial: isPartial,
        conflict: lot.conflict,
        reason: lot.reason,
      })
    }
  }

  pairs.sort(
    (a, b) =>
      a.registration.filed.localeCompare(b.registration.filed) ||
      a.registration.uid.localeCompare(b.registration.uid),
  )

  return { registrations, pairs, unmatchedRepayments }
}

export function summarizeLoans(filings: NormalisedFiling[]): LoanStatusSummary {
  const { pairs, unmatchedRepayments } = pairLoans(filings)
  const counts = { open: 0, repaid: 0, partial: 0, conflict: 0 }

  const items: LoanSummaryItem[] = pairs.map((pair) => {
    const reg = pair.registration
    const rep = pair.repayment
    let status: LoanStatus
    if (pair.conflict) {
      status = 'Date conflict — verify'
      counts.conflict += 1
    } else if (pair.partial) {
      status = 'Partially repaid'
      counts.partial += 1
    } else if (rep) {
      status = 'Repaid'
      counts.repaid += 1
    } else {
      status = 'Open'
      counts.open += 1
    }

    const lenderRaw = typeof reg.fields.lender === 'string' ? reg.fields.lender.trim() : ''
    const amountRaw =
      readAmountInr(reg) ?? (rep ? readAmountInr(rep) : null)

    return {
      key: `${reg.uid}-${rep?.uid ?? 'open'}`,
      lenderLabel: lenderRaw || 'Lender not stated',
      amountLabel: formatInrCompact(amountRaw),
      regDate: reg.filed,
      regId: reg.id,
      payDate: rep ? rep.filed : null,
      payId: rep ? rep.id : null,
      status,
    }
  })

  return {
    items,
    counts,
    unmatchedCount: unmatchedRepayments.length,
  }
}

export { formatInrCompact }
