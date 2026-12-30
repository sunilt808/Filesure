export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function formatLakh(value: number | null, decimals = 1): string {
  if (value === null || !Number.isFinite(value)) return '—'
  if (value !== 0 && Math.abs(value) < 0.01) {
    return value < 0 ? '−< ₹0.01 L' : '< ₹0.01 L'
  }
  const effectiveDecimals =
    decimals === 1 && value !== 0 && Math.abs(value) < 1 ? 2 : decimals
  const rounded = roundTo(value, effectiveDecimals)
  const sign = rounded < 0 ? '−' : ''
  const abs = Math.abs(rounded).toLocaleString('en-IN', {
    minimumFractionDigits: effectiveDecimals,
    maximumFractionDigits: effectiveDecimals,
  })
  return `${sign}₹${abs} L`
}

export function formatLakhExact(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—'
  if (value !== 0 && Math.abs(value) < 0.01) {
    return value < 0 ? '−< ₹0.01 L' : '< ₹0.01 L'
  }
  const rounded = roundTo(value, 2)
  const sign = rounded < 0 ? '−' : ''
  const abs = Math.abs(rounded).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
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

export function formatInrCompact(amountInr: number | null): string {
  if (amountInr === null || !Number.isFinite(amountInr)) return 'amount not stated'
  const abs = Math.abs(amountInr)
  const sign = amountInr < 0 ? '−' : ''
  if (abs >= 10_000_000) {
    const cr = (abs / 10_000_000).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')
    return `${sign}₹${cr} crore`
  }
  if (abs >= 100_000) {
    const lk = (abs / 100_000).toFixed(1).replace(/\.0$/, '')
    return `${sign}₹${lk} lakh`
  }
  return `${sign}${formatInr(abs)}`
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
