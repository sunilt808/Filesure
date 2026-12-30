import { isRecord } from './parse'
import type { DateFormat, InvalidRecord, NormalisedFiling, RawRecord } from './types'

export const KNOWN_UNITS = ['rupees', 'lakh', 'lakhs', 'crore', 'crores'] as const

export const CANONICAL_UNITS = ['rupees', 'lakhs', 'crores'] as const

export function parseFilingDate(value: unknown): { iso: string; format: DateFormat } | null {
  if (typeof value !== 'string') return null
  const text = value.trim()

  let year: number
  let month: number
  let day: number
  let format: DateFormat

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text)

  if (iso) {
    year = Number(iso[1])
    month = Number(iso[2])
    day = Number(iso[3])
    format = 'ISO'
  } else if (dmy) {
    day = Number(dmy[1])
    month = Number(dmy[2])
    year = Number(dmy[3])
    format = 'DD/MM/YYYY'
  } else {
    return null
  }

  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }

  return {
    iso: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    format,
  }
}

export function deriveFinancialYear(isoDate: string): string | null {
  const parsed = parseFilingDate(isoDate)
  if (!parsed) return null
  const year = Number(parsed.iso.slice(0, 4))
  const month = Number(parsed.iso.slice(5, 7))
  const start = month >= 4 ? year : year - 1
  const end = (start + 1) % 100
  return `${start}-${String(end).padStart(2, '0')}`
}

export function isValidFinancialYear(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = /^(\d{4})-(\d{2})$/.exec(value.trim())
  if (!match) return false
  const start = Number(match[1])
  const end = Number(match[2])
  return end === (start + 1) % 100
}

export function convertToLakh(value: number, unit: string): number | null {
  switch (unit.trim().toLowerCase()) {
    case 'rupees':
      return value / 100_000
    case 'lakh':
    case 'lakhs':
      return value
    case 'crore':
    case 'crores':
      return value * 100
    default:
      return null
  }
}

function readNumeric(value: unknown): { raw: number | null; error: string | null } {
  if (value === undefined || value === null) {
    return { raw: null, error: 'missing (not treated as zero)' }
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return { raw: null, error: 'not a valid number' }
  }
  return { raw: value, error: null }
}

export function normaliseRecord(
  raw: RawRecord,
  index: number,
): { filing: NormalisedFiling | null; invalid: InvalidRecord | null } {
  const reasons: string[] = []
  const id =
    typeof raw.id === 'string' || typeof raw.id === 'number'
      ? String(raw.id).trim()
      : ''
  if (!id) reasons.push('missing filing ID')

  const form =
    typeof raw.form === 'string' && raw.form.trim()
      ? raw.form.trim()
      : 'Unknown form'
  if (form === 'Unknown form') reasons.push('unknown form')

  const filedRaw = typeof raw.filed === 'string' ? raw.filed.trim() : ''
  const parsedDate = parseFilingDate(filedRaw)
  if (!parsedDate) reasons.push(`unrecognised filing date "${filedRaw || 'none'}"`)

  let financialYear: string | null = null
  let fyDerived = false
  const fyField = raw.financial_year
  if (fyField === null || fyField === undefined || fyField === '') {
    if (parsedDate) {
      financialYear = deriveFinancialYear(parsedDate.iso)
      fyDerived = true
    } else {
      reasons.push('financial year cannot be derived without a valid date')
    }
  } else if (isValidFinancialYear(fyField)) {
    financialYear = fyField.trim()
  } else {
    reasons.push(`unrecognised financial year "${String(fyField)}"`)
  }

  if (reasons.length > 0 && (!id || !financialYear)) {
    return {
      filing: null,
      invalid: { index, id: id || `row ${index + 1}`, reasons, fields: raw },
    }
  }

  const isAccounts = form.toLowerCase().includes('account')
  const unit =
    typeof raw.unit === 'string' && raw.unit.trim() ? raw.unit.trim().toLowerCase() : null
  const revenue = isAccounts ? readNumeric(raw.revenue) : { raw: null, error: null }
  const profit = isAccounts ? readNumeric(raw.profit) : { raw: null, error: null }
  const validationErrors = [...reasons]

  if (isAccounts) {
    if (!unit) {
      validationErrors.push('unit is missing')
    } else if (convertToLakh(1, unit) === null) {
      validationErrors.push(`unknown unit "${unit}"`)
    }

    if (revenue.error) validationErrors.push(`revenue ${revenue.error}`)
    if (revenue.raw !== null && revenue.raw < 0) {
      validationErrors.push('revenue is negative')
    }
    if (profit.error) validationErrors.push(`profit ${profit.error}`)
  }

  const revenueLakh =
    isAccounts && unit && revenue.raw !== null && revenue.raw >= 0
      ? convertToLakh(revenue.raw, unit)
      : null
  const profitLakh =
    isAccounts && unit && profit.raw !== null ? convertToLakh(profit.raw, unit) : null

  return {
    filing: {
      id,
      form,
      filed: parsedDate ? parsedDate.iso : '',
      filedRaw,
      dateFormat: parsedDate ? parsedDate.format : null,
      financialYear,
      fyDerived,
      unit,
      revenueRaw: revenue.raw,
      profitRaw: profit.raw,
      revenueLakh,
      profitLakh,
      note: typeof raw.note === 'string' ? raw.note.trim() : null,
      validationErrors,
      inputOrder: index,
      fields: raw,
    },
    invalid: null,
  }
}

export interface NormalisedResult {
  filings: NormalisedFiling[]
  invalidRecords: InvalidRecord[]
}

export function normaliseFilings(records: unknown[]): NormalisedResult {
  const filings: NormalisedFiling[] = []
  const invalidRecords: InvalidRecord[] = []

  records.forEach((record, index) => {
    if (!isRecord(record)) {
      invalidRecords.push({
        index,
        id: `row ${index + 1}`,
        reasons: ['record is not a JSON object'],
        fields: { value: record },
      })
      return
    }
    const result = normaliseRecord(record, index)
    if (result.filing) filings.push(result.filing)
    if (result.invalid) invalidRecords.push(result.invalid)
  })

  filings.sort((a, b) => {
    if (a.filed && b.filed) return a.filed.localeCompare(b.filed)
    if (a.filed) return -1
    if (b.filed) return 1
    return 0
  })

  return { filings, invalidRecords }
}
