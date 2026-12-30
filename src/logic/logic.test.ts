import { describe, expect, it } from 'vitest'
import sampleFilings from '../data/filings.json'
import messySampleRaw from '../data/messy-sample.json?raw'
import expectedValues from '../data/expected_values.json'
import { buildStoryFromPayload, buildStoryFromText } from './story'
import { formatInrCompact, formatLakh } from './format'
import { hasRevisionNote } from './issues'
import { pairLoans } from './loans'
import { classifyForm, convertToLakh, deriveFinancialYear, parseFilingDate } from './normalise'
import { parseFilingsInput } from './parse'
import {
  chartSeriesPoints,
  computeIssueCounts,
  computePerShareInr,
  describeEvent,
  filterIssues,
  filterTimelineYears,
  selectChartTicks,
  summarizeInvalidReasons,
} from './view'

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
    expect(story.issues.some((i) => i.id.startsWith('duplicate-S1081'))).toBe(true)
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
    const issue = story.issues.find(
      (i) => i.id.startsWith('unit-outlier-') && i.filingIds.includes('S1239'),
    )!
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
    const issue = story.issues.find(
      (i) => i.id.startsWith('loan-conflict-') && i.filingIds.includes('S1102'),
    )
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

  it('preserves literal HTML-like strings without executing them (rendered as text by React)', () => {
    const story = buildStoryFromPayload({
      company: '<script>alert(1)</script>',
      filings: [],
    })
    expect(story.company).toBe('<script>alert(1)</script>')
  })
})

describe('Phase 1 regression fixes (P1.1 - P1.9)', () => {
  it('P1.1: isolates unit corrections by uid and keeps all issue ids unique with duplicate ids', () => {
    const sameIdStory = buildStoryFromPayload({
      company: 'Same ID Co',
      filings: [
        { id: 'SAME', form: 'Accounts', filed: '2022-10-01', financial_year: '2021-22', unit: 'lakhs', revenue: 500, profit: 40 },
        { id: 'SAME', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'lakhs', revenue: 6.5, profit: 0.5 },
        { id: 'SAME', form: 'Accounts', filed: '2024-10-01', financial_year: '2023-24', unit: 'lakhs', revenue: 800, profit: 70 },
      ],
    })
    expect(sameIdStory.years.filter((y) => y.correction !== null)).toHaveLength(1)
    expect(sameIdStory.years.find((y) => y.fy === '2022-23')?.correction).not.toBeNull()

    const dupStory = buildStoryFromPayload({
      company: 'Dup Co',
      filings: [
        { id: 'DUP', form: 'Accounts', filed: '2021-10-01', financial_year: '2020-21', unit: 'bananas', revenue: 100, profit: 10 },
        { id: 'DUP', form: 'Accounts', filed: '2022-10-01', financial_year: '2021-22', unit: 'bananas', revenue: 120, profit: 12 },
      ],
    })
    const ids = dupStory.issues.map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('P1.2: distinguishes missing filings key, typo "filing", empty list, and bare arrays', () => {
    const missingKey = parseFilingsInput('{}')
    expect(missingKey.payload).toBeNull()
    expect(missingKey.errors[0]).toContain('"filings"')

    const typo = parseFilingsInput('{"filing":[{"id":"1"}]}')
    expect(typo.payload).toBeNull()
    expect(typo.errors[0]).toContain('plural')

    const emptyExplicit = parseFilingsInput('{"filings":[]}')
    expect(emptyExplicit.payload).not.toBeNull()
    expect(emptyExplicit.errors).toEqual([])

    const bareNonEmpty = parseFilingsInput('[{"id":"A1","form":"Accounts","filed":"2024-10-01","financial_year":"2023-24","unit":"lakhs","revenue":100,"profit":10}]')
    expect(bareNonEmpty.errors).toEqual([])
    expect(buildStoryFromText('[{"id":"A1","form":"Accounts","filed":"2024-10-01","financial_year":"2023-24","unit":"lakhs","revenue":100,"profit":10}]').hasFilings).toBe(true)
  })

  it('P1.3: classifies MCA form codes and describes them cleanly', () => {
    expect(classifyForm('AOC-4')).toBe('accounts')
    expect(classifyForm('AOC-4 XBRL')).toBe('accounts')
    expect(classifyForm('MGT-7')).toBe('annual-return')
    expect(classifyForm('MGT-7A')).toBe('annual-return')
    expect(classifyForm('CHG-1')).toBe('loan-registered')
    expect(classifyForm('CHG-4')).toBe('loan-repaid')

    const mcaStory = buildStoryFromPayload({
      company: 'MCA Co',
      filings: [
        { id: 'F1', form: 'AOC-4 XBRL', filed: '2024-10-15', financial_year: '2023-24', unit: 'lakhs', revenue: 500, profit: 40 },
        { id: 'F2', form: 'MGT-7A', filed: '2024-11-20', financial_year: '2023-24', shareholders: 4 },
        { id: 'F3', form: 'CHG-1', filed: '2024-05-01', lender: 'SBI', amount_inr: 5_000_000 },
        { id: 'F4', form: 'CHG-4', filed: '2024-09-01', lender: 'SBI', amount_inr: 5_000_000 },
      ],
    })
    expect(mcaStory.years[0].status).toBe('accounts')
    expect(mcaStory.years[0].revenueLakh).toBe(500)
    expect(describeEvent(mcaStory.events.find((e) => e.id === 'F2')!)).toContain('Annual return')
  })

  it('P1.4: derives accounts FY, normalizes YYYY-YYYY, and unplaces bad-date records', () => {
    const derived = buildStoryFromPayload({
      company: 'Derived FY Co',
      filings: [
        { id: 'A1', form: 'Accounts', filed: '2021-01-12', unit: 'lakhs', revenue: 198.3, profit: -22.6 },
        { id: 'A2', form: 'Accounts', filed: '2021-10-15', financial_year: '2020-2021', unit: 'lakhs', revenue: 250, profit: 20 },
        { id: 'BADF', form: 'Accounts', filed: 'not-a-date', financial_year: '2021-22', unit: 'lakhs', revenue: 10, profit: 1 },
      ],
    })
    expect(derived.events[0].financialYear).toBe('2019-20')
    expect(derived.events[0].fyDerived).toBe(true)
    expect(derived.years.some((y) => y.fy === '2020-21' && y.revenueLakh === 250)).toBe(true)
    expect(derived.invalidRecords.some((r) => r.id === 'BADF')).toBe(true)
    expect(derived.years.some((y) => y.filingId === 'BADF')).toBe(false)
    expect(formatLakh(0.02)).toBe('₹0.02 L')
    expect(formatLakh(0.002)).toBe('< ₹0.01 L')
  })

  it('P1.5: enforces truthful summary counts, revision notes, and post-correction revision deltas', () => {
    const s = sampleStory()
    expect(s.summary.highIssueCount).toBe(3)
    expect(s.summary.partYearFy).toBe('2016-17')
    expect(s.summary.sentences[4]).toBe('9 things to check in the data: 3 high-priority items and 6 other notes.')

    const invAndMed = buildStoryFromPayload({
      company: 'Mixed',
      filings: [
        { foo: 'bar' },
        { id: 'A1', form: 'Accounts', filed: '2024-10-01', financial_year: '2023-24', unit: 'bananas', revenue: 100, profit: 10 },
      ],
    })
    expect(invAndMed.summary.issueCount).toBe(2)
    expect(invAndMed.summary.highIssueCount).toBe(1)
    expect(invAndMed.summary.sentences[invAndMed.summary.sentences.length - 1]).toBe(
      '2 things to check in the data: 1 high-priority item and 1 other note.',
    )

    // FIX-02: 5 invalid records + 1 medium issue => 2 cards (All 2, High 1)
    const fiveInv = buildStoryFromPayload({
      company: 'Five Inv',
      filings: [
        { foo: 1 }, { foo: 2 }, { foo: 3 }, { foo: 4 }, { foo: 5 },
        { id: 'A1', form: 'Accounts', filed: '2024-10-01', financial_year: '2023-24', unit: 'bananas', revenue: 100, profit: 10 },
      ],
    })
    const cardCounts = computeIssueCounts(fiveInv.issues, fiveInv.invalidRecords)
    expect(fiveInv.summary.issueCount).toBe(cardCounts.all)
    expect(fiveInv.summary.highIssueCount).toBe(cardCounts.high)
    expect(cardCounts.all).toBe(2)
    expect(cardCounts.high).toBe(1)

    expect(hasRevisionNote('not revised')).toBe(false)
    expect(hasRevisionNote('Revised')).toBe(true)

    const revAndOutlier = buildStoryFromPayload({
      company: 'Rev Outlier Co',
      filings: [
        { id: 'Y1', form: 'Accounts', filed: '2022-10-01', financial_year: '2021-22', unit: 'lakhs', revenue: 120, profit: 10 },
        { id: 'R1', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'lakhs', revenue: 120, profit: 12 },
        { id: 'R2', form: 'Accounts', filed: '2023-11-01', financial_year: '2022-23', unit: 'lakhs', revenue: 1.3, profit: 0.13, note: 'Revised' },
        { id: 'Y3', form: 'Accounts', filed: '2024-10-01', financial_year: '2023-24', unit: 'lakhs', revenue: 150, profit: 15 },
      ],
    })
    const revIssue = revAndOutlier.issues.find((i) => i.id === 'revision-2022-23')!
    expect(revIssue.handling).toContain('₹130.0 L revenue')

    const steady = buildStoryFromPayload({
      company: 'Steady Co',
      filings: [
        { id: 'A1', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'lakhs', revenue: 500, profit: 50 },
        { id: 'A2', form: 'Accounts', filed: '2024-10-01', financial_year: '2023-24', unit: 'lakhs', revenue: 600, profit: 60 },
      ],
    })
    expect(steady.summary.sentences.join(' ')).not.toContain('Growth was uneven')
    expect(steady.summary.sentences.join(' ')).not.toContain('data notes below')

    const nullRev = buildStoryFromPayload({
      company: 'Null Rev Co',
      filings: [
        { id: 'A1', form: 'Accounts', filed: '2024-10-01', financial_year: '2023-24', unit: 'lakhs', revenue: null, profit: 10 },
      ],
    })
    expect(nullRev.summary.sentences[0]).not.toContain('revenue reached —')
  })

  it('P1.6: pairs loans by normalized lender+amount in FIFO order without false conflicts', () => {
    const cleanLoans = buildStoryFromPayload({
      company: 'Clean Loans Co',
      filings: [
        { id: 'L1', form: 'Loan registered', filed: '2020-01-10', lender: 'HDFC Bank', amount_inr: 5_000_000 },
        { id: 'P1', form: 'Loan repaid', filed: '2020-12-10', lender: 'HDFC Bank ', amount_inr: 5_000_000 },
        { id: 'L2', form: 'Loan registered', filed: '2021-03-10', lender: 'HDFC Bank', amount_inr: 5_000_000 },
        { id: 'P2', form: 'Loan repaid', filed: '2021-12-10', lender: 'HDFC Bank', amount_inr: 5_000_000 },
      ],
    })
    expect(cleanLoans.issues.filter((i) => i.id.startsWith('loan-conflict-'))).toHaveLength(0)

    const oneBeforeThree = buildStoryFromPayload({
      company: 'Conflict Co',
      filings: [
        { id: 'P1', form: 'Loan repaid', filed: '2020-01-01', lender: 'ICICI Bank ', amount_inr: 100_000 },
        { id: 'L1', form: 'Loan registered', filed: '2020-06-01', lender: 'ICICI Bank', amount_inr: 100_000 },
        { id: 'L2', form: 'Loan registered', filed: '2021-06-01', lender: 'ICICI Bank', amount_inr: 100_000 },
        { id: 'L3', form: 'Loan registered', filed: '2022-06-01', lender: 'ICICI Bank', amount_inr: 100_000 },
      ],
    })
    expect(oneBeforeThree.issues.filter((i) => i.id.startsWith('loan-conflict-'))).toHaveLength(1)
    expect(pairLoans(oneBeforeThree.events).pairs.filter((p) => p.conflict)).toHaveLength(1)
    expect(formatInrCompact(100_000)).toBe('₹1 lakh')
    expect(formatInrCompact(null)).toBe('amount not stated')
  })

  it('P1.8 & P1.9: selects bounded chart ticks and warns on endpoint unit anomalies without false sample warnings', () => {
    const ticks = selectChartTicks(
      Array.from({ length: 20 }, (_, i) => `${2005 + i}-${String((6 + i) % 100).padStart(2, '0')}`),
      5,
    )
    expect(ticks.length).toBeLessThanOrEqual(5)
    expect(ticks[0]).toBe('2005-06')
    expect(ticks[ticks.length - 1]).toBe('2024-25')

    expect(sampleStory().issues.some((i) => i.id.startsWith('suspected-unit-'))).toBe(false)

    const endpointDrop = buildStoryFromPayload({
      company: 'Endpoint Co',
      filings: [
        { id: 'A1', form: 'Accounts', filed: '2021-10-01', financial_year: '2020-21', unit: 'lakhs', revenue: 100, profit: 10 },
        { id: 'A2', form: 'Accounts', filed: '2022-10-01', financial_year: '2021-22', unit: 'lakhs', revenue: 120, profit: 12 },
        { id: 'A3', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'lakhs', revenue: 150, profit: 15 },
        { id: 'A4', form: 'Accounts', filed: '2024-10-01', financial_year: '2023-24', unit: 'lakhs', revenue: 135, profit: 13 },
        { id: 'A5', form: 'Accounts', filed: '2025-10-01', financial_year: '2024-25', unit: 'lakhs', revenue: 1.5, profit: 0.1 },
      ],
    })
    expect(endpointDrop.issues.some((i) => i.id.startsWith('suspected-unit-'))).toBe(true)
    expect(endpointDrop.years.find((y) => y.fy === '2024-25')?.correction).toBeNull()
  })
})

describe('Phase 2 features (P2.1 - P2.6)', () => {
  it('P2.1: summarizes loan statuses matching pairLoans and hides when no loans', () => {
    const s = sampleStory()
    expect(s.loans.counts.conflict).toBe(1)
    expect(s.loans.items[0].status).toBe('Date conflict — verify')

    const noLoans = buildStoryFromPayload({
      company: 'No Loans Co',
      filings: [
        { id: 'A1', form: 'Accounts', filed: '2024-10-01', financial_year: '2023-24', unit: 'lakhs', revenue: 100, profit: 10 },
      ],
    })
    expect(noLoans.loans.items).toHaveLength(0)
    expect(noLoans.loans.unmatchedCount).toBe(0)
  })

  it('P2.2: computes capital ownership strip and handles zero-share allotments safely', () => {
    const s = sampleStory()
    expect(s.capitalOwnership.incorporation?.capitalInr).toBe(100_000)
    expect(s.capitalOwnership.allotments[0].perShareInr).toBe(300)
    expect(s.capitalOwnership.shareholderTrail.map((t) => t.count)).toEqual([2, 2, 5])
    expect(computePerShareInr(100_000, 0)).toBeNull()
    expect(computePerShareInr(null, 1000)).toBeNull()
  })

  it('P2.3: filters issues by severity cleanly', () => {
    const s = sampleStory()
    const highs = filterIssues(s.issues, 'high')
    const checks = filterIssues(s.issues, 'medium')
    const notes = filterIssues(s.issues, 'low')
    expect(highs.length + checks.length + notes.length).toBe(s.issues.length)
    expect(highs.every((i) => i.severity === 'high')).toBe(true)
  })

  it('P2.4: maps chart series points for corrected vs asFiled modes', () => {
    const s = sampleStory()
    const corrected = chartSeriesPoints(s.years, 'revenue', 'corrected')
    const asFiled = chartSeriesPoints(s.years, 'revenue', 'asFiled')
    const c23 = corrected.find((p) => p.fy === '2023-24')!
    const a23 = asFiled.find((p) => p.fy === '2023-24')!
    expect(c23.value).toBe(891)
    expect(c23.corrected).toBe(true)
    expect(a23.value).toBe(8.91)
    expect(a23.corrected).toBe(false)
  })

  it('P2.5: filters timeline years by accounts and governance using formKind', () => {
    const mca = buildStoryFromPayload({
      company: 'MCA Filter Co',
      filings: [
        { id: 'F1', form: 'AOC-4', filed: '2023-10-01', financial_year: '2022-23', unit: 'lakhs', revenue: 100, profit: 10 },
        { id: 'F2', form: 'CHG-1', filed: '2024-05-01', lender: 'SBI', amount_inr: 1_000_000 },
        { id: 'F3', form: 'MGT-7', filed: '2024-11-01', financial_year: '2023-24', shareholders: 3 },
      ],
    })
    expect(filterTimelineYears(mca.years, 'accounts').map((y) => y.fy)).toEqual(['2022-23'])
    expect(filterTimelineYears(mca.years, 'governance').map((y) => y.fy)).toEqual(['2023-24', '2024-25'])
  })

  it('P2.6: loads messy-sample.json cleanly with unit correction, loans, capital, invalid record, and unique issue ids', () => {
    const messy = buildStoryFromText(messySampleRaw)
    expect(messy.hasFilings).toBe(true)
    expect(messy.company).toBe('Sunrise Agro Components Pvt Ltd')
    expect(messy.note).toContain('Demo sample')
    expect(messy.years.some((y) => y.correction !== null)).toBe(true)
    expect(messy.loans.items.length).toBeGreaterThanOrEqual(2)
    expect(messy.capitalOwnership.allotments.length).toBeGreaterThanOrEqual(2)
    expect(messy.invalidRecords.length).toBeGreaterThanOrEqual(1)
    expect(messy.issues.length).toBeGreaterThan(0)
    const ids = messy.issues.map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('Phase 3 scale & grouping (P3.1)', () => {
  it('groups consecutive missing FYs into one range issue while keeping sample 2020-21 unchanged', () => {
    expect(sampleStory().issues.some((i) => i.id === 'missing-accounts-2020-21')).toBe(true)

    const gapRange = buildStoryFromPayload({
      company: 'Gap Range Co',
      filings: [
        { id: 'A1', form: 'Accounts', filed: '2020-10-01', financial_year: '2019-20', unit: 'lakhs', revenue: 100, profit: 10 },
        { id: 'A2', form: 'Accounts', filed: '2024-10-01', financial_year: '2023-24', unit: 'lakhs', revenue: 200, profit: 20 },
      ],
    })
    const missingIssues = gapRange.issues.filter((i) => i.id.startsWith('missing-accounts-'))
    expect(missingIssues).toHaveLength(1)
    expect(missingIssues[0].id).toBe('missing-accounts-2020-21-2022-23')
  })

  it('handles huge FY spans (1800-01 to 2024-25) without phantom 1999-00 rows', () => {
    const hugeSpan = buildStoryFromPayload({
      company: 'Huge Span Co',
      filings: [
        { id: 'A1', form: 'Accounts', filed: '1801-10-01', financial_year: '1800-01', unit: 'lakhs', revenue: 10, profit: 1 },
        { id: 'A2', form: 'Accounts', filed: '2025-10-01', financial_year: '2024-25', unit: 'lakhs', revenue: 200, profit: 20 },
      ],
    })
    expect(hugeSpan.years.some((y) => y.fy === '1999-00')).toBe(false)
    expect(hugeSpan.years).toHaveLength(2)
    expect(hugeSpan.issues.filter((i) => i.id.startsWith('missing-accounts-'))).toHaveLength(1)
  })

  it('groups repetitive validation issues while keeping total filingIds count and unique issue ids', () => {
    const repeated = buildStoryFromPayload({
      company: 'Repeat Bad Unit Co',
      filings: Array.from({ length: 50 }, (_, i) => ({
        id: `F${i}`,
        form: 'Accounts',
        filed: '2024-10-01',
        financial_year: '2023-24',
        unit: 'pounds',
        revenue: 100,
        profit: 10,
      })),
    })
    const valIssues = repeated.issues.filter((i) => i.id.startsWith('validation-'))
    expect(valIssues).toHaveLength(1)
    expect(valIssues[0].filingIds).toHaveLength(50)
  })
})

describe('Post-review fixes (FIX-01 - FIX-13)', () => {
  it('FIX-03: does not blame healthy neighbours and withholds headline growth on suspected-unit years', () => {
    const s8a = buildStoryFromPayload({
      company: 'S8A Co',
      filings: [
        { id: 'B0', form: 'Accounts', filed: '2019-10-01', financial_year: '2018-19', unit: 'lakhs', revenue: 1000, profit: 100 },
        { id: 'B1', form: 'Accounts', filed: '2020-10-01', financial_year: '2019-20', unit: 'lakhs', revenue: 40, profit: 4 },
        { id: 'B2', form: 'Accounts', filed: '2021-10-01', financial_year: '2020-21', unit: 'lakhs', revenue: 1100, profit: 110 },
      ],
    })
    const suspects = s8a.issues.filter((i) => i.id.startsWith('suspected-unit-'))
    expect(suspects).toHaveLength(1)
    expect(suspects[0].filingIds).toEqual(['B1'])
    expect(s8a.summary.sentences.join(' ')).not.toContain('2650.0%')
    expect(s8a.summary.sentences.join(' ')).toContain('withheld')
  })

  it('FIX-04: groups distinct unknown units into one issue and bounds all issue messages', () => {
    const manyUnits = buildStoryFromPayload({
      company: 'Many Units Co',
      filings: Array.from({ length: 1500 }, (_, i) => ({
        id: `U${i}`,
        form: 'Accounts',
        filed: '2024-10-01',
        financial_year: '2023-24',
        unit: `weird-unit-${i}`,
        revenue: 100,
        profit: 10,
      })),
    })
    expect(manyUnits.issues.length).toBeLessThan(10)
    expect(manyUnits.issues.every((i) => i.message.length <= 600)).toBe(true)
  })

  it('FIX-06 & FIX-09: marks derived FY on annual return without false "none for FY" and orders shareholders by FY', () => {
    const s4 = cloneSample()
    const s1015 = (s4.filings as Array<Record<string, unknown>>).find((f) => f.id === 'S1015')!
    s1015.financial_year = null
    const story = buildStoryFromPayload(s4)
    const cov = story.issues.find((i) => i.id === 'annual-return-coverage')!
    expect(cov.message).not.toContain('none for FY 2016-17')
    expect(describeEvent(story.events.find((e) => e.id === 'S1015')!)).toContain('estimated from filing date')

    const lateReturn = buildStoryFromPayload({
      company: 'Late Return Co',
      filings: [
        { id: 'R1', form: 'MGT-7', filed: '2023-10-15', financial_year: '2021-22', shareholders: 12 },
        { id: 'R2', form: 'MGT-7', filed: '2023-06-15', financial_year: '2022-23', shareholders: 30 },
        { id: 'R3', form: 'MGT-7', filed: '2024-10-15', financial_year: '2023-24', shareholders: 45 },
      ],
    })
    expect(lateReturn.capitalOwnership.shareholderTrail.map((t) => t.count)).toEqual([12, 30, 45])
  })

  it('FIX-07 & FIX-08: keeps exact 8.91 tooltip notes, 2-decimal per-share, and summarizes invalid reasons', () => {
    const s = sampleStory()
    const asFiled = chartSeriesPoints(s.years, 'revenue', 'asFiled')
    const p23 = asFiled.find((p) => p.fy === '2023-24')!
    expect(p23.asFiledComparisonNote).toContain('As filed: ₹8.91 L')
    expect(p23.asFiledComparisonNote).toContain('declared unit: lakhs')
    expect(computePerShareInr(1000, 80)).toBe(12.5)
    expect(summarizeInvalidReasons([{ uid: 'r0', index: 0, id: 'X', reasons: ['unrecognised filing date "bad"'], fields: {} }])).toContain('unrecognised filing date')
  })

  it('FIX-10: skips YoY across >10y gaps, attaches range badges, treats identical re-filings as Low, and ignores lakh/lakhs synonyms', () => {
    const s5a = buildStoryFromPayload({
      company: 'Chasm Co',
      filings: [
        { id: 'A1', form: 'Accounts', filed: '2005-10-01', financial_year: '2004-05', unit: 'lakhs', revenue: 100, profit: 10 },
        { id: 'A2', form: 'Accounts', filed: '2019-10-01', financial_year: '2018-19', unit: 'lakhs', revenue: 200, profit: 20 },
      ],
    })
    expect(s5a.years.find((y) => y.fy === '2018-19')?.yoyRevenuePct).toBeNull()
    expect(s5a.omittedGapLabels.length).toBe(1)

    const s5b = buildStoryFromPayload({
      company: 'Range Badge Co',
      filings: [
        { id: 'A1', form: 'Accounts', filed: '2018-10-01', financial_year: '2017-18', unit: 'lakhs', revenue: 100, profit: 10 },
        { id: 'A2', form: 'Accounts', filed: '2022-10-01', financial_year: '2021-22', unit: 'lakhs', revenue: 200, profit: 20 },
      ],
    })
    expect(s5b.years.find((y) => y.fy === '2018-19')?.issueIds).toContain('missing-accounts-2018-19-2020-21')
    expect(s5b.years.find((y) => y.fy === '2019-20')?.issueIds).toContain('missing-accounts-2018-19-2020-21')
    expect(s5b.years.find((y) => y.fy === '2020-21')?.issueIds).toContain('missing-accounts-2018-19-2020-21')

    const identicalRefile = buildStoryFromPayload({
      company: 'Refile Co',
      filings: [
        { id: 'A1', form: 'Accounts', filed: '2020-09-10', financial_year: '2019-20', unit: 'lakh', revenue: 500, profit: 50 },
        { id: 'A2', form: 'Accounts', filed: '2020-09-12', financial_year: '2019-20', unit: 'lakhs', revenue: 500, profit: 50 },
      ],
    })
    expect(identicalRefile.issues.some((i) => i.id === 'refile-2019-20' && i.severity === 'low')).toBe(true)
    expect(identicalRefile.issues.some((i) => i.id === 'mixed-units')).toBe(false)
  })

  it('FIX-11 & FIX-13: fixes loan-not-paid polarity, reads numeric strings, strips legal suffixes, and supports partial repayments', () => {
    expect(classifyForm('Loan not paid')).toBe('other')
    expect(classifyForm('Loan unpaid')).toBe('other')
    expect(classifyForm('Loan repaid')).toBe('loan-repaid')
    expect(classifyForm('CHG-4')).toBe('loan-repaid')

    const loansCo = buildStoryFromPayload({
      company: 'Partial Loans Co',
      filings: [
        { id: 'L1', form: 'CHG-1', filed: '2021-01-10', lender: 'HDFC Bank Ltd.', amount_inr: '10000000' },
        { id: 'P1', form: 'CHG-4', filed: '2021-12-10', lender: 'HDFC Bank', amount_inr: 4000000 },
      ],
    })
    expect(describeEvent(loansCo.events[0])).toContain('1.0 crore')
    expect(loansCo.loans.counts.partial).toBe(1)
    expect(loansCo.loans.items[0].status).toBe('Partially repaid')
    expect(loansCo.issues.filter((i) => i.id === 'loan-orphan-repayment')).toHaveLength(0)
  })
})

describe('annual return coverage', () => {
  it('lists a year that has no accounts as also lacking an annual return', () => {
    const story = buildStoryFromPayload(sampleFilings)
    const issue = story.issues.find((i) => i.id === 'annual-return-coverage')
    expect(issue?.message).toContain('FY 2020-21')
  })
})

describe('story milestones', () => {
  it('says what happened beyond revenue and profit', () => {
    const { sentences } = buildStoryFromPayload(sampleFilings).summary
    expect(sentences.join(' ')).toContain('by allotting shares')
    expect(sentences.join(' ')).toContain('registered 1 loan')
  })

  it('does not claim profit stayed positive when profit is zero or missing', () => {
    const zeroProfit = buildStoryFromPayload({
      company: 'Break Even Co',
      filings: [
        { id: 'A1', form: 'AOC-4', filed: '2024-10-01', financial_year: '2023-24', unit: 'lakhs', revenue: 100, profit: 0 },
        { id: 'A2', form: 'AOC-4', filed: '2025-10-01', financial_year: '2024-25', unit: 'lakhs', revenue: 120, profit: null },
      ],
    })
    const text = zeroProfit.summary.sentences.join(' ')
    expect(text).not.toContain('Profit stayed positive')
    expect(text).toContain('No loss is reported in the years that state a profit.')
  })

  it('reports unreadable accounts when all accounts records fail validation', () => {
    const unreadable = buildStoryFromPayload({
      company: 'Bad Dates Co',
      filings: [
        { id: 'BAD-1', form: 'AOC-4', filed: '32/13/2022', financial_year: '2022-23', unit: 'lakhs', revenue: 100, profit: 10 },
      ],
    })
    const text = unreadable.summary.sentences.join(' ')
    expect(text).not.toContain('There are no accounts in this file')
    expect(text).toContain('Accounts records were present in this file, but none could be read or placed')
  })
})
