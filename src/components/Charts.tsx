import { useEffect, useState } from 'react'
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
import { formatLakh, formatLakhExact, formatPct } from '../logic/format'
import type { Story, YearRow } from '../logic/types'
import {
  CHART_WINDOW,
  chartSeriesPoints,
  chartWindow,
  selectChartTicks,
  type ChartMode,
  type ChartPoint,
} from '../logic/view'

function useIsNarrow(maxWidth = 640): boolean {
  const [narrow, setNarrow] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= maxWidth : false,
  )
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia(`(max-width: ${maxWidth}px)`)
    const update = () => setNarrow(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [maxWidth])
  return narrow
}

function ChartTooltip({
  active,
  payload,
  mode,
}: TooltipProps<number, string> & { mode: ChartMode }) {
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
            {mode === 'asFiled' ? formatLakhExact(point.value) : formatLakh(point.value)}
            {point.loss && <span className="ml-2 text-xs font-medium text-loss">Loss</span>}
          </p>
          {point.filingId && <p className="mt-1 text-xs text-muted">Filing {point.filingId}</p>}
          {point.correctionNote && (
            <p className="mt-1 text-xs text-accent">{point.correctionNote}</p>
          )}
          {point.asFiledComparisonNote && (
            <p className="mt-1 text-xs text-accent">{point.asFiledComparisonNote}</p>
          )}
        </>
      )}
    </div>
  )
}

interface Props {
  story: Story
  selectedFy?: string | null
  visible?: boolean
  onSelectYear?: (fy: string) => void
  onReady?: () => void
}

function HatchDefs({ idPrefix }: { idPrefix: string }) {
  return (
    <defs>
      <pattern
        id={`${idPrefix}-hatch-accent`}
        patternUnits="userSpaceOnUse"
        width="8"
        height="8"
        patternTransform="rotate(45)"
      >
        <rect width="8" height="8" fill="#e6f3f1" />
        <rect width="3" height="8" fill="#0f6b66" />
      </pattern>
      <pattern
        id={`${idPrefix}-hatch-loss`}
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

export function Charts({ story, selectedFy = null, visible: chartsVisible = true, onSelectYear, onReady }: Props) {
  const [showAll, setShowAll] = useState(false)
  const [mode, setMode] = useState<ChartMode>('corrected')
  const [everVisible, setEverVisible] = useState(chartsVisible)
  useEffect(() => {
    setShowAll(false)
    setMode('corrected')
    setEverVisible(false)
  }, [story])
  useEffect(() => {
    if (chartsVisible) setEverVisible(true)
  }, [chartsVisible])
  useEffect(() => {
    onReady?.()
  }, [onReady])
  const shouldRenderCharts = chartsVisible || everVisible

  const isNarrow = useIsNarrow()
  const visible = chartWindow(story.years, showAll)
  const hasCorrections = story.years.some((y) => y.correction !== null)
  const activeMode: ChartMode = hasCorrections ? mode : 'corrected'
  const revenuePoints = chartSeriesPoints(visible, 'revenue', activeMode)
  const profitPoints = chartSeriesPoints(visible, 'profit', activeMode)
  const gapYears = visible.filter((y) => y.status === 'missing').map((y) => y.fy.slice(2))
  const correctedYears =
    activeMode === 'corrected'
      ? visible.filter((y) => y.correction !== null).map((y) => y.fy.slice(2))
      : []
  const selectedTicks = selectChartTicks(
    visible.map((y) => y.fy.slice(2)),
    isNarrow ? 5 : 10,
  )
  const xAxisProps = {
    dataKey: 'label' as const,
    ticks: selectedTicks,
    interval: 0 as const,
    tick: { fontSize: isNarrow ? 10 : 11, fill: '#5c6a7d' },
    tickLine: false,
    axisLine: { stroke: '#dfe5ec' },
  }
  const partYearFy = story.summary.partYearFy
  const partYearNextFy = partYearFy
    ? `${Number(partYearFy.slice(0, 4)) + 1}-${String((Number(partYearFy.slice(0, 4)) + 2) % 100).padStart(2, '0')}`
    : null
  const tableCaption =
    visible.length === story.years.length
      ? `The numbers in a table — all ${visible.length} financial years`
      : `The numbers in a table — latest ${visible.length} of ${story.years.length} financial years (${visible[0].fy} to ${visible[visible.length - 1].fy})`

  const renderBar = (point: ChartPoint, metric: 'revenue' | 'profit', idPrefix: string) => {
    let fill = '#0f6b66'
    if (metric === 'profit' && point.loss) fill = '#b3261e'
    if (point.corrected) {
      fill = point.loss ? `url(#${idPrefix}-hatch-loss)` : `url(#${idPrefix}-hatch-accent)`
    }
    const isSelected = selectedFy === point.fy
    const dimmed = Boolean(selectedFy) && !isSelected
    return (
      <Cell
        key={point.fy}
        fill={fill}
        fillOpacity={dimmed ? 0.5 : 1}
        stroke={isSelected ? '#0f172a' : undefined}
        strokeWidth={isSelected ? 2.5 : 0}
      />
    )
  }

  return (
    <section aria-labelledby="charts-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="charts-heading" className="scroll-mt-20 text-lg font-semibold">
            Revenue and profit, year by year
          </h2>
          {onSelectYear && (
            <p className="no-print text-xs text-accent">
              Tap any chart bar or table row to explore that year&apos;s figures, events, and original filings.
            </p>
          )}
        </div>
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
            Unit corrected (heuristic — verify)
          </span>
        )}
        {gapYears.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-0 border-l-2 border-dashed border-muted" aria-hidden="true" />
            No accounts (gap)
          </span>
        )}
      </div>

      {(story.years.length > CHART_WINDOW || hasCorrections) && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          {hasCorrections ? (
            <div role="group" aria-label="Chart figures mode" className="inline-flex rounded-lg border border-line bg-white p-1">
              <button
                type="button"
                aria-pressed={activeMode === 'corrected'}
                onClick={() => setMode('corrected')}
                className={`min-h-[44px] rounded-md px-3.5 text-sm font-medium transition-colors ${
                  activeMode === 'corrected' ? 'bg-accent text-white' : 'text-ink hover:bg-paper'
                }`}
              >
                Corrected
              </button>
              <button
                type="button"
                aria-pressed={activeMode === 'asFiled'}
                onClick={() => setMode('asFiled')}
                className={`min-h-[44px] rounded-md px-3.5 text-sm font-medium transition-colors ${
                  activeMode === 'asFiled' ? 'bg-accent text-white' : 'text-ink hover:bg-paper'
                }`}
              >
                As filed
              </button>
            </div>
          ) : (
            <span />
          )}
          {story.years.length > CHART_WINDOW && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="min-h-[44px] rounded-lg border border-line bg-white px-4 text-sm font-medium text-accent hover:bg-accentSoft"
            >
              {showAll ? 'Show latest 15 years' : `Show all ${story.years.length} years`}
            </button>
          )}
        </div>
      )}

      {activeMode === 'asFiled' && (
        <p className="rounded-xl border border-accent/30 bg-accentSoft px-4 py-2.5 text-xs text-accent">
          Unverified figures — converted from declared units without unit corrections. Summary KPIs,
          table values and YoY %, and the data audit remain based on corrected figures.
        </p>
      )}

      <div className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
        <h3 className="text-base font-semibold">Revenue</h3>
        <p className="text-sm text-muted">Annual revenue, ₹ lakh</p>
        <div
          role="img"
          aria-label={`Bar chart of yearly revenue${visible.length ? ` from FY ${visible[0].fy} to FY ${visible[visible.length - 1].fy}` : ''}. Full figures are in the table below.`}
          className="mt-4 h-[240px] w-full sm:h-[280px]"
        >
          {shouldRenderCharts && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenuePoints} margin={{ top: 24, right: 8, left: 0, bottom: 4 }}>
                <Customized component={<HatchDefs idPrefix="rev" />} />
                <CartesianGrid vertical={false} stroke="#edf1f5" />
                <XAxis {...xAxisProps} />
                <YAxis width={48} tick={{ fontSize: 12, fill: '#5c6a7d' }} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip mode={activeMode} />} cursor={{ fill: 'rgba(15, 107, 102, 0.08)' }} />
                {gapYears.map((label) => (
                  <ReferenceLine
                    key={label}
                    x={label}
                    stroke="#9aa7b6"
                    strokeDasharray="4 4"
                    label={{ value: 'no accounts', position: 'insideTop', fill: '#5c6a7d', fontSize: 10 }}
                  />
                ))}
                <Bar
                  dataKey="value"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                  className={onSelectYear ? 'cursor-pointer' : undefined}
                  onClick={(entry) => {
                    const pt = entry as unknown as ChartPoint | undefined
                    if (pt?.fy && onSelectYear) onSelectYear(pt.fy)
                  }}
                >
                  {revenuePoints.map((point) => renderBar(point, 'revenue', 'rev'))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <ChartFootnotes gaps={gapYears} corrected={correctedYears} visible={visible} story={story} showAll={showAll} mode={activeMode} />
      </div>

      <div className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
        <h3 className="text-base font-semibold">Profit</h3>
        <p className="text-sm text-muted">Profit after tax, ₹ lakh — below zero is a loss</p>
        <div
          role="img"
          aria-label={`Bar chart of yearly profit after tax${visible.length ? ` from FY ${visible[0].fy} to FY ${visible[visible.length - 1].fy}` : ''}. Full figures are in the table below.`}
          className="mt-4 h-[240px] w-full sm:h-[280px]"
        >
          {shouldRenderCharts && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profitPoints} margin={{ top: 24, right: 8, left: 0, bottom: 4 }}>
                <Customized component={<HatchDefs idPrefix="profit" />} />
                <CartesianGrid vertical={false} stroke="#edf1f5" />
                <XAxis {...xAxisProps} />
                <YAxis width={48} tick={{ fontSize: 12, fill: '#5c6a7d' }} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip mode={activeMode} />} cursor={{ fill: 'rgba(15, 107, 102, 0.08)' }} />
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
                <Bar
                  dataKey="value"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                  className={onSelectYear ? 'cursor-pointer' : undefined}
                  onClick={(entry) => {
                    const pt = entry as unknown as ChartPoint | undefined
                    if (pt?.fy && onSelectYear) onSelectYear(pt.fy)
                  }}
                >
                  {profitPoints.map((point) => renderBar(point, 'profit', 'profit'))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <ChartFootnotes gaps={gapYears} corrected={correctedYears} visible={visible} story={story} showAll={showAll} mode={activeMode} />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-sm">
        <p className="no-print px-4 pt-3 text-xs text-muted sm:hidden">
          Swipe sideways to see Margin &amp; Revenue change →
        </p>
        <table className="w-full min-w-[540px] text-left text-sm">
          <caption className="px-4 pt-4 text-left text-sm font-semibold sm:px-6">
            {tableCaption}
          </caption>
          <thead>
            <tr className="border-b border-line bg-paper/60 text-xs uppercase tracking-wide text-muted">
              <th scope="col" className="px-4 py-3 sm:px-6">FY</th>
              <th scope="col" className="px-4 py-3 text-right">Revenue</th>
              <th scope="col" className="px-4 py-3 text-right">Profit</th>
              <th scope="col" className="px-4 py-3 text-right">Margin</th>
              <th scope="col" className="px-4 py-3 text-right">Revenue change</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr
                key={row.fy}
                onClick={() => onSelectYear?.(row.fy)}
                className={`border-b border-line last:border-0 transition-colors ${
                  onSelectYear ? 'cursor-pointer hover:bg-accentSoft/50' : 'hover:bg-paper/60'
                } ${
                  selectedFy === row.fy
                    ? 'bg-[#cce8e4] shadow-[inset_4px_0_0_0_#0f766e]'
                    : row.status === 'missing'
                      ? 'bg-paper/40'
                      : ''
                }`}
              >
                <td
                  className={`px-4 py-3 sm:px-6 ${
                    selectedFy === row.fy ? 'font-semibold text-[#0f766e]' : 'font-medium'
                  }`}
                >
                  {row.fy}
                  {row.correction && (
                    <span className="ml-2 inline-block rounded bg-accentSoft px-2 py-0.5 text-xs font-medium text-accent">
                      heuristic fix (verify)
                    </span>
                  )}
                  {row.status === 'missing' && (
                    <span className="ml-2 inline-block rounded bg-paper px-2 py-0.5 text-xs font-medium text-muted">
                      no accounts
                    </span>
                  )}
                </td>
                <td className="tabular whitespace-nowrap px-4 py-3 text-right">{formatLakh(row.revenueLakh)}</td>
                <td
                  className={`tabular whitespace-nowrap px-4 py-3 text-right ${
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
                      : (
                        <>
                          {formatPct(row.yoyRevenuePct)}
                          {partYearNextFy === row.fy && (
                            <span title={`FY ${partYearFy} was a part year`}>*</span>
                          )}
                        </>
                      )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {partYearFy && visible.some((r) => r.fy === partYearNextFy && r.yoyRevenuePct !== null) && (
          <p className="border-t border-line px-4 py-2.5 text-xs text-muted sm:px-6">
            * Against part-year FY {partYearFy}.
          </p>
        )}
      </div>
    </section>
  )
}

function ChartFootnotes({
  gaps,
  corrected,
  visible,
  story,
  showAll,
  mode,
}: {
  gaps: string[]
  corrected: string[]
  visible: YearRow[]
  story: Story
  showAll: boolean
  mode: ChartMode
}) {
  const visibleIds = new Set(visible.map((y) => y.fy))
  const hiddenCorrections = story.years.filter((y) => y.correction && !visibleIds.has(y.fy))
  const gapFullLabels = visible.filter((y) => y.status === 'missing').map((y) => `FY ${y.fy}`)

  return (
    <div className="mt-3 space-y-1 text-xs text-muted">
      {mode === 'asFiled' && (
        <p>
          As-filed view: bars show figures converted from the unit written in each filing, before
          unit corrections. Compare hatched years in Corrected view before using growth percentages.
        </p>
      )}
      {!showAll && story.years.length > CHART_WINDOW && visible.length > 0 && (
        <p>
          Showing FY {visible[0].fy} to FY {visible[visible.length - 1].fy} ({visible.length} of{' '}
          {story.years.length} financial years). {story.years.length - visible.length} earlier years
          are shown via &quot;Show all {story.years.length} years&quot;.
        </p>
      )}
      {gaps.length > 0 && (
        <p>
          {gapFullLabels.join(', ')}: no accounts filed — shown as a gap, not zero, with no
          year-on-year change for the following year.
        </p>
      )}
      {story.omittedGapLabels.length > 0 && (
        <p>{story.omittedGapLabels.join(' ')}</p>
      )}
      {corrected.length > 0 && (
        <p>
          Hatched bars (FY {corrected.join(', FY ')}) show a unit correction.{' '}
          {visible
            .filter((y) => y.correction)
            .map(
              (y) =>
                `${y.filingId} was filed as ${formatLakhExact(y.correction!.filedRevenueLakh)} in "${y.correction!.fromUnit}" and read as ${formatLakhExact(y.revenueLakh)} in "${y.correction!.toUnit}"`,
            )
            .join('; ')}
          .
        </p>
      )}
      {hiddenCorrections.length > 0 && (
        <p>
          {hiddenCorrections.length} unit correction{hiddenCorrections.length === 1 ? '' : 's'}{' '}
          appl{hiddenCorrections.length === 1 ? 'ies' : 'y'} to earlier years outside this window.
        </p>
      )}
    </div>
  )
}
