import { describe, expect, it } from 'vitest'
import sampleFilings from '../data/filings.json'
import expectedValues from '../data/expected_values.json'
import { buildStoryFromPayload, buildStoryFromText } from './story'
import { convertToLakh, deriveFinancialYear, parseFilingDate } from './normalise'
import { parseFilingsInput } from './parse'

type ExpectedRow = (typeof expectedValues)[number]

const sampleStory = () => buildStoryFromPayload(sampleFilings)

function cloneSample() {
  return JSON.parse(JSON.stringify(sampleFilings)) as typeof sampleFilings
}

describe('unit conversion and dates', () => {
  it('converts rupees and crores to lakh', () => {
    expect(convertToLakh(1_840_000, 'rupees')).toBe(18.4)
    expect(convertToLakh(6.38, 'crores')).toBe(638)
    expect(convertToLakh(96.4, 'lakhs')).toBe(96.4)
  })

  it('parses ISO and DD/MM/YYYY dates and rejects bad dates', () => {
    expect(parseFilingDate('2019-10-29')).toEqual({ iso: '2019-10-29', format: 'ISO' })
    expect(parseFilingDate('29/10/2019')).toEqual({ iso: '2019-10-29', format: 'DD/MM/YYYY' })
    expect(parseFilingDate('31/02/2019')).toBeNull()
    expect(parseFilingDate('not a date')).toBeNull()
    expect(parseFilingDate(20191029)).toBeNull()
  })

  it('derives April-to-March financial years', () => {
    expect(deriveFinancialYear('2016-07-11')).toBe('2016-17')
    expect(deriveFinancialYear('2020-12-02')).toBe('2020-21')
    expect(deriveFinancialYear('2021-02-15')).toBe('2020-21')
    expect(deriveFinancialYear('2021-04-01')).toBe('2021-22')
  })
})

describe('sample dataset against expected_values.json', () => {
  it('matches every expected figure', () => {
    const story = sampleStory()
    expect(story.years).toHaveLength(expectedValues.length)

    for (const expected of expectedValues as ExpectedRow[]) {
      const row = story.years.find((y) => y.fy === expected.fy)
      expect(row, `missing FY ${expected.fy}`).toBeDefined()
      if ('status' in expected && expected.status === 'missing') {
        expect(row!.status).toBe('missing')
        expect(row!.revenueLakh).toBeNull()
        expect(row!.profitLakh).toBeNull()
        continue
      }
      expect(row!.status).toBe('accounts')
      expect(row!.filingId).toBe(expected.filing)
      expect(row!.revenueLakh).toBeCloseTo(expected.revenue_lakh!, 4)
      expect(row!.profitLakh).toBeCloseTo(expected.profit_lakh!, 4)
      expect(row!.marginPct).toBeCloseTo(expected.margin_pct!, 2)
      if (expected.yoy_revenue_pct === null) {
        expect(row!.yoyRevenuePct).toBeNull()
      } else {
        expect(row!.yoyRevenuePct).toBeCloseTo(expected.yoy_revenue_pct!, 1)
      }
    }
  })

  it('counts duplicate S1081 once and keeps both in the raw list', () => {
    const story = sampleStory()
    expect(story.events.filter((e) => e.id === 'S1081')).toHaveLength(2)
    expect(story.years.find((y) => y.fy === '2018-19')?.filingId).toBe('S1081')
    expect(story.issues.some((i) => i.id === 'duplicate-S1081')).toBe(true)
  })

  it('uses revised S1171 instead of S1166', () => {
    const story = sampleStory()
    const row = story.years.find((y) => y.fy === '2021-22')!
    expect(row.filingId).toBe('S1171')
    expect(row.revenueLakh).toBe(412.9)
    expect(row.profitLakh).toBe(29.8)
    const issue = story.issues.find((i) => i.id === 'revision-2021-22')!
    expect(issue.filingIds).toEqual(expect.arrayContaining(['S1166', 'S1171']))
    expect(issue.handling).toContain('+₹10.0 L revenue')
    expect(issue.handling).toContain('−₹1.7 L profit')
  })

  it('shows FY20-21 as a gap with no YoY for FY21-22', () => {
    const story = sampleStory()
    const gap = story.years.find((y) => y.fy === '2020-21')!
    expect(gap.status).toBe('missing')
    expect(gap.events.map((e) => e.id)).toEqual(expect.arrayContaining(['S1130', 'S1131']))
    expect(story.years.find((y) => y.fy === '2021-22')!.yoyRevenuePct).toBeNull()
    expect(story.issues.some((i) => i.id === 'missing-accounts-2020-21')).toBe(true)
  })

  it('corrects S1239 by a general unit-outlier rule and flags it', () => {
    const story = sampleStory()
    const row = story.years.find((y) => y.fy === '2023-24')!
    expect(row.revenueLakh).toBe(891)
    expect(row.profitLakh).toBe(77)
    expect(row.correction).toMatchObject({
      fromUnit: 'lakhs',
      toUnit: 'crores',
      filedRevenue: 8.91,
      filedProfit: 0.77,
    })
    const issue = story.issues.find((i) => i.id === 'unit-outlier-S1239')!
    expect(issue.severity).toBe('high')
    expect(issue.message).toContain('8.91')
    expect(issue.handling).toContain('891.0')
  })

  it('does not flag a normal revenue drop', () => {
    const payload = cloneSample()
    const filings = payload.filings as Array<Record<string, unknown>>
    const normal = filings.find((f) => f.id === 'S1239')!
    normal.revenue = 520
    normal.profit = 44
    normal.unit = 'lakhs'

    const story = buildStoryFromPayload(payload)
    expect(story.issues.some((i) => i.id.startsWith('unit-outlier-'))).toBe(false)
    expect(story.years.find((y) => y.fy === '2023-24')!.revenueLakh).toBe(520)
  })

  it('flags a loan repaid before it was registered', () => {
    const story = sampleStory()
    const issue = story.issues.find((i) => i.id === 'loan-conflict-S1190-S1102')
    expect(issue).toBeDefined()
    expect(issue!.severity).toBe('high')
    expect(issue!.filingIds).toEqual(expect.arrayContaining(['S1102', 'S1190']))
    expect(issue!.handling).toContain('kept exactly as filed')
  })

  it('flags mixed date formats and does not fault non-accounts filings for missing units', () => {
    const story = sampleStory()
    expect(story.issues.some((i) => i.id === 'date-formats')).toBe(true)
    expect(story.issues.filter((i) => i.id.startsWith('validation-'))).toHaveLength(0)
    expect(story.issues).toHaveLength(9)
  })

  it('does not use profit margin to justify the unit fix', () => {
    const row = sampleStory().years.find((y) => y.fy === '2023-24')!
    expect(row.correction!.filedRevenueLakh).not.toBeNull()
    expect(row.marginPct).toBe(8.64)
  })
})

describe('validation and edge inputs', () => {
  it('treats null as unknown, not zero', () => {
    const payload = cloneSample()
    const accounts = (payload.filings as Array<Record<string, unknown>>).filter(
      (f) => f.form === 'Accounts',
    )
    accounts[0].revenue = null
    accounts[0].profit = null

    const story = buildStoryFromPayload(payload)
    const row = story.years.find((y) => y.fy === '2016-17')!
    expect(row.revenueLakh).toBeNull()
    expect(row.profitLakh).toBeNull()
    expect(row.marginPct).toBeNull()
    expect(row.yoyRevenuePct).toBeNull()
    expect(story.issues.some((i) => i.filingIds.includes('S1014'))).toBe(true)
  })

  it('keeps good records when values, units, forms or years are bad', () => {
    const payload = {
      company: 'Test Co',
      filings: [
        { id: 'A1', form: 'Accounts', filed: '2020-10-01', financial_year: '2019-20', unit: 'lakhs', revenue: 'abc', profit: 10 },
        { id: 'A2', form: 'Accounts', filed: '2021-10-01', financial_year: '2020-21', unit: 'bananas', revenue: 100, profit: 10 },
        { id: 'A3', form: null, filed: '2022-10-01', financial_year: '2021-22', unit: 'lakhs', revenue: 100, profit: 10 },
        { id: 'A4', form: 'Accounts', filed: '2023-10-01', financial_year: '2019', unit: 'lakhs', revenue: 100, profit: 10 },
        { id: 'A5', form: 'Accounts', filed: '30/02/2023', financial_year: null, unit: 'lakhs', revenue: 100, profit: 10 },
        { id: 'A6', form: 'Accounts', filed: '2024-10-01', financial_year: '2023-24', unit: 'lakhs', revenue: -5, profit: 10 },
        { id: 'A7', form: 'Accounts', filed: '2025-10-01', financial_year: '2024-25', unit: 'lakhs', revenue: 200, profit: 20 },
      ],
    }
    const story = buildStoryFromPayload(payload)
    expect(story.summary.sentences.length).toBeGreaterThan(0)
    expect(story.years.find((y) => y.fy === '2024-25')?.revenueLakh).toBe(200)
    expect(story.issues.length).toBeGreaterThanOrEqual(6)
    expect(story.invalidRecords.length).toBeGreaterThanOrEqual(1)
    expect(story.years.every((y) => Number.isFinite(y.revenueLakh ?? 0))).toBe(true)
  })

  it('handles empty, wrong-shape and broken JSON plainly', () => {
    expect(buildStoryFromText('').hasFilings).toBe(false)
    expect(buildStoryFromText('{}').hasFilings).toBe(false)
    expect(buildStoryFromText('[]').hasFilings).toBe(false)
    expect(buildStoryFromText('{"filings":[]}').hasFilings).toBe(false)
    expect(parseFilingsInput('not json').errors[0]).toContain('not valid JSON')
    expect(parseFilingsInput('{"filings":"nope"}').errors[0]).toContain('must be a list')
    expect(parseFilingsInput('x'.repeat(1_000_001)).errors[0]).toContain('too large')
  })

  it('handles a single year, no accounts, and 2,000 filings', () => {
    const single = buildStoryFromPayload({
      company: 'Solo',
      filings: [
        { id: 'S1', form: 'Incorporation', filed: '2016-07-11', financial_year: null },
      ],
    })
    expect(single.years).toHaveLength(1)
    expect(single.years[0].status).toBe('missing')
    expect(single.summary.sentences[0]).toContain('no accounts')

    const many = {
      company: 'Big',
      filings: Array.from({ length: 2000 }, (_, i) => ({
        id: `F${i}`,
        form: 'Other',
        filed: '2020-10-01',
        financial_year: '2020-21',
      })),
    }
    const start = Date.now()
    const bigStory = buildStoryFromPayload(many)
    expect(bigStory.events).toHaveLength(2000)
    expect(Date.now() - start).toBeLessThan(2000)
  })

  it('keeps script-like company names as plain text', () => {
    const story = buildStoryFromPayload({
      company: '<script>alert(1)</script>',
      filings: [],
    })
    expect(story.company).toBe('<script>alert(1)</script>')
  })
})
