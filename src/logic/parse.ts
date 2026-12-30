import type { FilingPayload, ParseResult, RawRecord } from './types'

export const MAX_INPUT_BYTES = 1_000_000

const encoder = new TextEncoder()

export function parseFilingsInput(text: string): ParseResult {
  const trimmed = text.replace(/^\uFEFF/, '').trim()
  if (!trimmed) {
    return { payload: { filings: [] }, errors: [] }
  }

  if (encoder.encode(text).length > MAX_INPUT_BYTES) {
    return {
      payload: null,
      errors: ['That file is too large. Please use a JSON file under 1 MB.'],
    }
  }

  let value: unknown
  try {
    value = JSON.parse(trimmed)
  } catch {
    return {
      payload: null,
      errors: ['That is not valid JSON. Please upload or paste a .json file.'],
    }
  }

  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    if (Array.isArray(value) && value.length === 0) {
      return { payload: { filings: [] }, errors: [] }
    }
    return {
      payload: null,
      errors: ['Expected a JSON object with a "filings" list.'],
    }
  }

  const obj = value as FilingPayload
  if (obj.filings === undefined) {
    return { payload: { ...obj, filings: [] }, errors: [] }
  }
  if (!Array.isArray(obj.filings)) {
    return {
      payload: null,
      errors: ['The "filings" field must be a list of records.'],
    }
  }

  return { payload: obj, errors: [] }
}

export function isRecord(value: unknown): value is RawRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
