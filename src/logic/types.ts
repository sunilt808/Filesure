export type IssueSeverity = 'high' | 'medium' | 'low'

export interface Issue {
  id: string
  severity: IssueSeverity
  fy: string | null
  fyList?: string[]
  filingIds: string[]
  message: string
  handling: string
}

export interface RawRecord {
  [key: string]: unknown
}

export interface FilingPayload {
  company?: unknown
  note?: unknown
  filings?: unknown
  [key: string]: unknown
}

export type DateFormat = 'ISO' | 'DD/MM/YYYY'

export type FormKind =
  | 'accounts'
  | 'annual-return'
  | 'loan-registered'
  | 'loan-repaid'
  | 'incorporation'
  | 'share-allotment'
  | 'director-joined'
  | 'director-left'
  | 'other'

export interface NormalisedFiling {
  uid: string
  id: string
  form: string
  kind: FormKind
  filed: string
  filedRaw: string
  dateFormat: DateFormat | null
  financialYear: string | null
  fyDerived: boolean
  unit: string | null
  declaredUnit: string | null
  revenueRaw: number | null
  profitRaw: number | null
  revenueLakh: number | null
  profitLakh: number | null
  note: string | null
  validationErrors: string[]
  inputOrder: number
  fields: RawRecord
}

export interface InvalidRecord {
  uid: string
  index: number
  id: string
  reasons: string[]
  fields: RawRecord
}

export type YearStatus = 'accounts' | 'missing' | 'invalid'

export interface UnitCorrection {
  fromUnit: string
  toUnit: string
  filedRevenue: number
  filedProfit: number | null
  filedRevenueLakh: number | null
  filedProfitLakh: number | null
  correctedRevenueLakh: number
  correctedProfitLakh: number | null
}

export interface YearRow {
  fy: string
  status: YearStatus
  filingId: string | null
  revenueLakh: number | null
  profitLakh: number | null
  marginPct: number | null
  yoyRevenuePct: number | null
  correction: UnitCorrection | null
  issueIds: string[]
  events: NormalisedFiling[]
  accountsFiling: NormalisedFiling | null
}

export interface StorySummary {
  firstFy: string | null
  lastFy: string | null
  latestAccountsFy: string | null
  partYearFy: string | null
  yearCount: number
  latestRevenueLakh: number | null
  latestProfitLakh: number | null
  lossYears: string[]
  missingYears: string[]
  issueCount: number
  highIssueCount: number
  sentences: string[]
}

export type LoanStatus = 'Repaid' | 'Partially repaid' | 'Open' | 'Date conflict — verify'

export interface LoanSummaryItem {
  key: string
  lenderLabel: string
  amountLabel: string
  regDate: string
  regId: string
  payDate: string | null
  payId: string | null
  status: LoanStatus
}

export interface LoanStatusSummary {
  items: LoanSummaryItem[]
  counts: {
    open: number
    repaid: number
    partial: number
    conflict: number
  }
  unmatchedCount: number
}

export interface CapitalAllotment {
  id: string
  date: string
  fy: string | null
  shares: number | null
  raisedInr: number | null
  perShareInr: number | null
}

export interface CapitalOwnership {
  incorporation: { date: string; capitalInr: number | null } | null
  allotments: CapitalAllotment[]
  totalRaisedInr: number | null
  shareholderTrail: Array<{ fy: string; count: number; id: string }>
}

export interface Story {
  company: string
  note: string | null
  years: YearRow[]
  omittedGapLabels: string[]
  issues: Issue[]
  events: NormalisedFiling[]
  invalidRecords: InvalidRecord[]
  parseErrors: string[]
  summary: StorySummary
  loans: LoanStatusSummary
  capitalOwnership: CapitalOwnership
  hasFilings: boolean
}

export interface ParseResult {
  payload: FilingPayload | null
  errors: string[]
}
