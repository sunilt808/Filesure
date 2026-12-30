import { formatLakh } from '../logic/format'
import type { Story } from '../logic/types'

interface SummaryProps {
  story: Story
  isCustom: boolean
  onDownload: () => void
}

export function Summary({ story, isCustom, onDownload }: SummaryProps) {
  const { summary } = story
  const latestProfitIsLoss =
    summary.latestProfitLakh !== null && summary.latestProfitLakh < 0
  const yearCount = summary.yearCount
  const fallbackNote = isCustom
    ? 'Figures from your uploaded JSON (not independently verified).'
    : 'Made-up company and figures for this project.'
  const spanLabel =
    summary.firstFy && summary.lastFy
      ? summary.firstFy === summary.lastFy
        ? `FY ${summary.firstFy} (1 financial year)`
        : `FY ${summary.firstFy} to FY ${summary.lastFy} (${yearCount} financial years)`
      : null

  return (
    <header className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">
            A company&apos;s story · FileSure
          </p>
          <h1 className="break-words text-2xl font-semibold leading-tight sm:text-3xl">
            {story.company}
          </h1>
          <p className="text-sm text-muted">
            {story.note ?? fallbackNote}
            {spanLabel && <> · {spanLabel}</>}
          </p>
        </div>
        <button
          type="button"
          onClick={onDownload}
          className="min-h-[44px] shrink-0 rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink shadow-sm transition-colors hover:border-accent hover:bg-accentSoft hover:text-accent"
        >
          Download filings (JSON)
        </button>
      </div>

      <section aria-labelledby="story-heading" className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <h2 id="story-heading" className="scroll-mt-20 text-lg font-semibold">
          The story in a minute
        </h2>
        <div className="mt-3 space-y-2 text-base leading-relaxed">
          {summary.sentences.map((sentence, index) => (
            <p key={index}>{sentence}</p>
          ))}
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-line/60 border-t-2 border-t-accent bg-paper p-3.5">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Latest revenue
            </dt>
            <dd className="tabular mt-1 text-lg font-semibold text-ink">
              {formatLakh(summary.latestRevenueLakh)}
            </dd>
            <dd className="text-xs text-muted">
              {summary.latestRevenueLakh !== null && summary.latestAccountsFy
                ? `FY ${summary.latestAccountsFy}`
                : 'Not stated'}
            </dd>
          </div>
          <div
            className={`rounded-xl border border-line/60 border-t-2 bg-paper p-3.5 ${
              latestProfitIsLoss ? 'border-t-loss' : 'border-t-accent'
            }`}
          >
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Latest profit
            </dt>
            <dd
              className={`tabular mt-1 text-lg font-semibold ${
                latestProfitIsLoss ? 'text-loss' : 'text-ink'
              }`}
            >
              {formatLakh(summary.latestProfitLakh)}
            </dd>
            <dd className={`text-xs ${latestProfitIsLoss ? 'font-medium text-loss' : 'text-muted'}`}>
              {latestProfitIsLoss ? 'Loss' : summary.latestProfitLakh !== null ? 'Profit' : 'Not stated'}
            </dd>
          </div>
          <div className="rounded-xl border border-line/60 border-t-2 border-t-muted/50 bg-paper p-3.5">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Loss years
            </dt>
            <dd className="tabular mt-1 text-lg font-semibold text-ink">
              {summary.lossYears.length}
            </dd>
            <dd className="break-words text-xs text-muted">
              {summary.lossYears.length > 0
                ? `FY ${summary.lossYears.join(', FY ')}`
                : 'None in this file'}
            </dd>
          </div>
          <div
            className={`rounded-xl border border-line/60 border-t-2 bg-paper p-3.5 ${
              story.issues.some((i) => i.severity === 'high') || story.invalidRecords.length > 0
                ? 'border-t-loss'
                : 'border-t-muted/50'
            }`}
          >
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Things to check
            </dt>
            <dd className="tabular mt-1 text-lg font-semibold text-ink">
              {summary.issueCount}
            </dd>
            <dd className="text-xs text-muted">
              {summary.highIssueCount} high priority
            </dd>
          </div>
        </dl>
      </section>
    </header>
  )
}
