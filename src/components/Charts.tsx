import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Customized,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TooltipProps } from 'recharts'
import { formatLakh, formatPct } from '../logic/format'
import type { Story, YearRow } from '../logic/types'
import { CHART_WINDOW, chartWindow } from '../logic/view'

interface ChartPoint {
  fy: string
  label: string
  value: number | null
  filingId: string | null
  corrected: boolean
  loss: boolean
  correctionNote: string | null
}

function toPoints(years: YearRow[], metric: 'revenue' | 'profit'): ChartPoint[] {
  return years.map((row) => ({
    fy: row.fy,
    label: row.fy.slice(2),
    value: metric === 'revenue' ? row.revenueLakh : row.profitLakh,
    filingId: row.filingId,
    corrected: row.correction !== null,
    loss: row.profitLakh !== null && row.profitLakh < 0,
    correctionNote: row.correction
      ? `Filed as ${formatLakh(row.correction.filedRevenueLakh)} revenue / ${formatLakh(row.correction.filedProfitLakh)} profit in "${row.correction.fromUnit}"`
      : null,
  }))
}

function HatchDefs() {
  return (
    <defs>
      <pattern
        id="hatch-accent"
        patternUnits="userSpaceOnUse"
        width="8"
        height="8"
        patternTransform="rotate(45)"
      >
        <rect width="8" height="8" fill="#e6f3f1" />
        <rect width="3" height="8" fill="#0f6b66" />
      </pattern>
      <pattern
        id="hatch-loss"
        patternUnits="userSpaceOnUse"
        width="8"
        height="8"
        patternTransform="rotate(45)"
      >
        <rect width="8" height="8" fill="#fdecea" />
        <rect width="3" height="8" fill="#b3261e" />
      </pattern>
    </defs>
  )
}

function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload as ChartPoint
  return (
    <div className="max-w-xs rounded-lg border border-line bg-white p-3 text-sm shadow-sm">
      <p className="font-semibold">FY {point.fy}</p>
      {point.value === null ? (
        <p className="mt-1 text-muted">No accounts filed (gap, not zero)</p>
      ) : (
        <>
          <p className="tabular mt-1 font-semibold text-ink">
            {formatLakh(point.value)}
            {point.loss && <span className="ml-2 text-xs font-medium text-loss">Loss</span>}
          </p>
          {point.filingId && <p className="mt-1 text-xs text-muted">Filing {point.filingId}</p>}
          {point.correctionNote && (
            <p className="mt-1 text-xs text-accent">{point.correctionNote}</p>
          )}
        </>
      )}
    </div>
  )
}

interface Props {
  story: Story
}

export function Charts({ story }: Props) {
  const [showAll, setShowAll] = useState(false)
  const visible = chartWindow(story.years, showAll)
  const revenuePoints = toPoints(visible, 'revenue')
  const profitPoints = toPoints(visible, 'profit')
  const gapYears = visible.filter((y) => y.status === 'missing').map((y) => y.fy.slice(2))
  const correctedYears = visible.filter((y) => y.correction !== null).map((y) => y.fy.slice(2))
  const tickInterval = visible.length > 12 ? 'preserveStartEnd' : 0

  const renderBar = (point: ChartPoint, metric: 'revenue' | 'profit') => {
    let fill = '#0f6b66'
    if (metric === 'profit' && point.loss) fill = '#b3261e'
    if (point.corrected) fill = point.loss ? 'url(#hatch-loss)' : 'url(#hatch-accent)'
    return <Cell key={point.fy} fill={fill} />
  }

  return (
    <section aria-labelledby="charts-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="charts-heading" className="scroll-mt-20 text-lg font-semibold">
          Revenue and profit, year by year
        </h2>
        <p className="text-xs text-muted">All figures in ₹ lakh (100 lakh = 1 crore)</p>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-line bg-white px-4 py-2.5 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-accent" aria-hidden="true" />
          Reported figure
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-loss" aria-hidden="true" />
          Loss
        </span>
        {correctedYears.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-sm border border-accent"
              style={{
                background: 'repeating-linear-gradient(45deg, #e6f3f1, #e6f3f1 2px, #0f6b66 2px, #0f6b66 4px)',
              }}
              aria-hidden="true"
            />
            Unit corrected
          </span>
        )}
        {gapYears.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-0 border-l-2 border-dashed border-muted" aria-hidden="true" />
            No accounts (gap)
          </span>
        )}
      </div>

      {story.years.length > CHART_WINDOW && (
        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="min-h-[44px] rounded-lg border border-line bg-white px-4 text-sm font-medium text-accent hover:bg-accentSoft"
        >
          {showAll ? 'Show latest 15 years' : `Show all ${story.years.length} years`}
        </button>
      )}

      <div className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
        <h3 className="text-base font-semibold">Revenue</h3>
        <p className="text-sm text-muted">Annual revenue, ₹ lakh</p>
        <div className="mt-4 h-[240px] w-full sm:h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenuePoints} margin={{ top: 24, right: 8, left: 0, bottom: 4 }}>
              <Customized component={HatchDefs} />
              <CartesianGrid vertical={false} stroke="#edf1f5" />
              <XAxis dataKey="label" interval={tickInterval} tick={{ fontSize: 12, fill: '#5c6a7d' }} tickLine={false} axisLine={{ stroke: '#dfe5ec' }} />
              <YAxis width={48} tick={{ fontSize: 12, fill: '#5c6a7d' }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f2f5f8' }} />
              {gapYears.map((label) => (
                <ReferenceLine
                  key={label}
                  x={label}
                  stroke="#9aa7b6"
                  strokeDasharray="4 4"
                  label={{ value: 'no accounts', position: 'insideTop', fill: '#5c6a7d', fontSize: 10 }}
                />
              ))}
              <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={48}>
                {revenuePoints.map((point) => renderBar(point, 'revenue'))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ChartFootnotes gaps={gapYears} corrected={correctedYears} story={story} />
      </div>

      <div className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
        <h3 className="text-base font-semibold">Profit</h3>
        <p className="text-sm text-muted">Profit after tax, ₹ lakh — below zero is a loss</p>
        <div className="mt-4 h-[240px] w-full sm:h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={profitPoints} margin={{ top: 24, right: 8, left: 0, bottom: 4 }}>
              <Customized component={HatchDefs} />
              <CartesianGrid vertical={false} stroke="#edf1f5" />
              <XAxis dataKey="label" interval={tickInterval} tick={{ fontSize: 12, fill: '#5c6a7d' }} tickLine={false} axisLine={{ stroke: '#dfe5ec' }} />
              <YAxis width={48} tick={{ fontSize: 12, fill: '#5c6a7d' }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f2f5f8' }} />
              <ReferenceLine y={0} stroke="#9aa7b6" />
              {gapYears.map((label) => (
                <ReferenceLine
                  key={label}
                  x={label}
                  stroke="#9aa7b6"
                  strokeDasharray="4 4"
                  label={{ value: 'no accounts', position: 'insideTop', fill: '#5c6a7d', fontSize: 10 }}
                />
              ))}
              <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={48}>
                {profitPoints.map((point) => renderBar(point, 'profit'))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ChartFootnotes gaps={gapYears} corrected={correctedYears} story={story} />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-sm">
        <table className="w-full min-w-[540px] text-left text-sm">
          <caption className="px-4 pt-4 text-left text-sm font-semibold sm:px-6">
            The numbers in a table
          </caption>
          <thead>
            <tr className="border-b border-line bg-paper/60 text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 sm:px-6">FY</th>
              <th className="px-4 py-3 text-right">Revenue</th>
              <th className="px-4 py-3 text-right">Profit</th>
              <th className="px-4 py-3 text-right">Margin</th>
              <th className="px-4 py-3 text-right">Revenue change</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr
                key={row.fy}
                className={`border-b border-line last:border-0 transition-colors hover:bg-paper/60 ${
                  row.status === 'missing' ? 'bg-paper/40' : ''
                }`}
              >
                <td className="px-4 py-3 font-medium sm:px-6">
                  {row.fy}
                  {row.correction && (
                    <span className="ml-2 inline-block rounded bg-accentSoft px-2 py-0.5 text-xs font-medium text-accent">
                      unit corrected
                    </span>
                  )}
                  {row.status === 'missing' && (
                    <span className="ml-2 inline-block rounded bg-paper px-2 py-0.5 text-xs font-medium text-muted">
                      no accounts
                    </span>
                  )}
                </td>
                <td className="tabular px-4 py-3 text-right">{formatLakh(row.revenueLakh)}</td>
                <td
                  className={`tabular px-4 py-3 text-right ${
                    row.profitLakh !== null && row.profitLakh < 0 ? 'font-medium text-loss' : ''
                  }`}
                >
                  {formatLakh(row.profitLakh)}
                  {row.profitLakh !== null && row.profitLakh < 0 && (
                    <span className="ml-1 text-xs">loss</span>
                  )}
                </td>
                <td className="tabular px-4 py-3 text-right">{formatPct(row.marginPct, 2)}</td>
                <td className="tabular px-4 py-3 text-right">
                  {row.status === 'missing'
                    ? 'gap'
                    : row.yoyRevenuePct === null
                      ? '—'
                      : formatPct(row.yoyRevenuePct)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function ChartFootnotes({
  gaps,
  corrected,
  story,
}: {
  gaps: string[]
  corrected: string[]
  story: Story
}) {
  return (
    <div className="mt-3 space-y-1 text-xs text-muted">
      {gaps.length > 0 && (
        <p>
          FY {gaps.join(', FY ')}: no accounts filed — shown as a gap, not zero, with no
          year-on-year change for the following year.
        </p>
      )}
      {corrected.length > 0 && (
        <p>
          Hatched bars (FY {corrected.join(', FY ')}) show a unit correction.{' '}
          {story.years
            .filter((y) => y.correction)
            .map((y) => `${y.filingId} was filed as ${formatLakh(y.correction!.filedRevenueLakh)} in "${y.correction!.fromUnit}" and read as ${formatLakh(y.revenueLakh)} in "${y.correction!.toUnit}"`)
            .join('; ')}
          .
        </p>
      )}
    </div>
  )
}
