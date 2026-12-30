export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function formatLakh(value: number | null, decimals = 1): string {
  if (value === null || !Number.isFinite(value)) return '—'
  const rounded = roundTo(value, decimals)
  const sign = rounded < 0 ? '−' : ''
  const abs = Math.abs(rounded).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return `${sign}₹${abs} L`
}

export function formatPct(value: number | null, decimals = 1): string {
  if (value === null || !Number.isFinite(value)) return '—'
  const rounded = roundTo(value, decimals)
  const sign = rounded < 0 ? '−' : ''
  return `${sign}${Math.abs(rounded).toFixed(decimals)}%`
}

export function formatSignedLakh(value: number): string {
  const sign = value < 0 ? '−' : '+'
  return `${sign}₹${Math.abs(roundTo(value, 1)).toLocaleString('en-IN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} L`
}

export function formatInr(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—'
  return `₹${Math.round(value).toLocaleString('en-IN')}`
}

export function formatShortDate(iso: string): string {
  if (!iso) return 'date unknown'
  const [year, month, day] = iso.split('-')
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${Number(day)} ${months[Number(month) - 1] ?? month} ${year}`
}

export function formatFy(fy: string): string {
  return `FY ${fy}`
}
