import { formatInrCompact } from './format'
import type { NormalisedFiling } from './types'

export type LoanStatus = 'Repaid' | 'Open' | 'Date conflict — verify'

export interface LoanPair {
  registration: NormalisedFiling
  repayment: NormalisedFiling | null
  conflict: boolean
  reason: string
}

export interface LoanPairResult {
  registrations: NormalisedFiling[]
  pairs: LoanPair[]
  unmatchedRepayments: NormalisedFiling[]
}

export function normalizeLender(raw: unknown): string {
  return String(raw ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
}

function readAmountInr(filing: NormalisedFiling): number | null {
  const val = filing.fields.amount_inr
  return typeof val === 'number' && Number.isFinite(val) ? val : null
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
    const amount = readAmountInr(loan)
    const key = `${lenderKey}|${amount ?? 'na'}`
    const list = groups.get(key) ?? []
    list.push(loan)
    groups.set(key, list)
  }

  const pairs: LoanPair[] = []
  const unmatchedRepayments: NormalisedFiling[] = []

  for (const group of groups.values()) {
    const regs = group.filter((f) => f.kind === 'loan-registered')
    const repays = group.filter((f) => f.kind === 'loan-repaid')

    const pairIndices = new Map<string, number>()
    for (const reg of regs) {
      pairIndices.set(reg.uid, pairs.length)
      pairs.push({
        registration: reg,
        repayment: null,
        conflict: false,
        reason: '',
      })
    }

    const usedRegUids = new Set<string>()
    for (const rep of repays) {
      // Prefer the earliest unmatched registration dated on or before repayment
      const priorReg = regs.find((r) => !usedRegUids.has(r.uid) && r.filed <= rep.filed)
      if (priorReg) {
        usedRegUids.add(priorReg.uid)
        const idx = pairIndices.get(priorReg.uid)!
        pairs[idx] = {
          registration: priorReg,
          repayment: rep,
          conflict: false,
          reason: '',
        }
        continue
      }

      // Otherwise look ahead for the nearest future unmatched registration
      const futureReg = regs.find((r) => !usedRegUids.has(r.uid) && r.filed > rep.filed)
      if (futureReg) {
        usedRegUids.add(futureReg.uid)
        const idx = pairIndices.get(futureReg.uid)!
        pairs[idx] = {
          registration: futureReg,
          repayment: rep,
          conflict: true,
          reason: 'Repayment is dated before loan registration for the same lender and amount.',
        }
        continue
      }

      unmatchedRepayments.push(rep)
    }
  }

  pairs.sort(
    (a, b) =>
      a.registration.filed.localeCompare(b.registration.filed) ||
      a.registration.uid.localeCompare(b.registration.uid),
  )

  return { registrations, pairs, unmatchedRepayments }
}

export { formatInrCompact }
