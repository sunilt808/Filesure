import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import sampleFilings from './data/filings.json'
import { buildStoryFromPayload, buildStoryFromText } from './logic/story'
import type { Story } from './logic/types'
import type { IssueFilter } from './logic/view'
import { Issues, ISSUES_PAGE_SIZE } from './components/Issues'
import { LoadData } from './components/LoadData'
import { Logo } from './components/Logo'
import { RawList } from './components/RawList'
import { Summary } from './components/Summary'
import { Timeline } from './components/Timeline'

const Charts = lazy(() => import('./components/Charts').then((m) => ({ default: m.Charts })))

const sampleRaw = JSON.stringify(sampleFilings, null, 2) + '\n'
const sampleStory = buildStoryFromPayload(sampleFilings)

function downloadJson(text: string) {
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'filings.json'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function App() {
  const [story, setStory] = useState<Story>(sampleStory)
  const [rawText, setRawText] = useState<string>(sampleRaw)
  const [error, setError] = useState<string | null>(null)
  const [isCustom, setIsCustom] = useState(false)
  const [issueFilter, setIssueFilter] = useState<IssueFilter>('all')
  const [issuePage, setIssuePage] = useState(0)
  const [chartsReady, setChartsReady] = useState(false)
  const [revealedIssueId, setRevealedIssueId] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)

  useEffect(() => {
    if (!revealedIssueId) return
    const timer = window.setTimeout(() => setRevealedIssueId(null), 2500)
    return () => window.clearTimeout(timer)
  }, [revealedIssueId])

  const pendingLoadRef = useRef<{ outer: number; inner: number | null } | null>(null)

  function clearPendingLoad() {
    const pending = pendingLoadRef.current
    if (!pending) return
    window.cancelAnimationFrame(pending.outer)
    if (pending.inner !== null) window.cancelAnimationFrame(pending.inner)
    pendingLoadRef.current = null
  }

  useEffect(() => {
    return () => {
      const pending = pendingLoadRef.current
      if (!pending) return
      window.cancelAnimationFrame(pending.outer)
      if (pending.inner !== null) window.cancelAnimationFrame(pending.inner)
      pendingLoadRef.current = null
    }
  }, [])

  function handleLoad(text: string) {
    clearPendingLoad()
    const next = buildStoryFromText(text)
    if (next.parseErrors.length > 0) {
      setError(next.parseErrors[0])
      setAnalyzing(false)
      return
    }
    setError(null)
    setAnalyzing(true)
    const job = { outer: 0, inner: null as number | null }
    pendingLoadRef.current = job
    job.outer = window.requestAnimationFrame(() => {
      job.inner = window.requestAnimationFrame(() => {
        if (pendingLoadRef.current !== job) return
        pendingLoadRef.current = null
        setStory(next)
        setRawText(text)
        setIsCustom(true)
        setIssueFilter('all')
        setIssuePage(0)
        setAnalyzing(false)
        if (window.location.hash !== '#/analysis') {
          window.location.hash = '#/analysis'
        }
        window.scrollTo({ top: 0, behavior: 'auto' })
      })
    })
  }

  function handleReset() {
    clearPendingLoad()
    setAnalyzing(false)
    setStory(sampleStory)
    setRawText(sampleRaw)
    setError(null)
    setIsCustom(false)
    setIssueFilter('all')
    setIssuePage(0)
    if (window.location.hash === '#/analysis') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  function handleRevealIssue(issueId: string) {
    setIssueFilter('all')
    const idx = story.issues.findIndex((i) => i.id === issueId)
    if (idx >= 0) {
      setIssuePage(Math.floor(idx / ISSUES_PAGE_SIZE))
    }
    setRevealedIssueId(issueId)
    window.requestAnimationFrame(() => {
      document.getElementById(`issue-${issueId}`)?.scrollIntoView({ behavior: 'smooth' })
    })
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <nav aria-label="Primary" className="no-print sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Logo className="h-9 w-9 shrink-0" />
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-ink">FileSure</span>
              <span className="block text-xs font-medium text-muted">Company Story</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-muted sm:gap-4">
            {story.hasFilings && (
              <>
                <a href="#story-heading" className="hidden min-h-[44px] items-center px-1 hover:text-accent sm:inline-flex">
                  Summary
                </a>
                <a href="#charts-heading" className="hidden min-h-[44px] items-center px-1 hover:text-accent sm:inline-flex">
                  Financials
                </a>
                <a href="#timeline-heading" className="hidden min-h-[44px] items-center px-1 hover:text-accent sm:inline-flex">
                  Timeline
                </a>
                <a href="#issues" className="hidden min-h-[44px] items-center px-1 hover:text-accent sm:inline-flex">
                  Data audit
                </a>
                <a href="#load-data" className="inline-flex min-h-[44px] items-center px-1 hover:text-accent">
                  Load JSON
                </a>
                <button
                  type="button"
                  onClick={() => downloadJson(rawText)}
                  className="min-h-[44px] rounded-lg border border-line bg-paper px-3 text-xs font-medium text-ink transition-colors hover:border-accent hover:bg-accentSoft hover:text-accent"
                >
                  Download JSON
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-4xl space-y-10 px-4 py-6 sm:px-6 sm:py-10">
        {analyzing ? (
          <section
            aria-live="polite"
            className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-line bg-white p-8 text-center shadow-sm"
          >
            <div
              className="h-10 w-10 animate-spin rounded-full border-4 border-accentSoft border-t-accent"
              aria-hidden="true"
            />
            <h1 className="mt-4 text-xl font-semibold text-ink">Analyzing filings…</h1>
            <p className="mt-2 max-w-md text-sm text-muted">
              Normalising units, checking anomalies &amp; loan dates, and building your 1-minute company story.
            </p>
          </section>
        ) : story.hasFilings ? (
          <>
            {isCustom && (
              <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accentSoft px-4 py-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-accent">Analysis Result</span>
                  <span className="text-muted">· Opened from your uploaded/selected JSON</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[44px] rounded-lg border border-line bg-white px-3.5 text-xs font-medium text-ink hover:bg-paper"
                  >
                    ← Back to sample dashboard
                  </button>
                  <a
                    href="#load-data"
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-accent px-3.5 text-xs font-medium text-white hover:opacity-90"
                  >
                    Analyze another file
                  </a>
                </div>
              </div>
            )}
            <Summary
              story={story}
              isCustom={isCustom}
              chartsReady={chartsReady}
              onDownload={() => downloadJson(rawText)}
            />
            <div id="charts">
              <Suspense
                fallback={
                  <div
                    className="h-96 animate-pulse rounded-2xl border border-line bg-white p-6 text-sm text-muted"
                    role="status"
                  >
                    Loading charts…
                  </div>
                }
              >
                <Charts story={story} onReady={() => setChartsReady(true)} />
              </Suspense>
            </div>
            <Timeline story={story} onRevealIssue={handleRevealIssue} />
            <Issues
              issues={story.issues}
              invalidRecords={story.invalidRecords}
              filter={issueFilter}
              onFilterChange={(next) => {
                setIssueFilter(next)
                setIssuePage(0)
              }}
              page={issuePage}
              onPageChange={setIssuePage}
              revealedIssueId={revealedIssueId}
            />
            <RawList story={story} />
          </>
        ) : (
          <section className="rounded-2xl border border-line bg-white p-6 text-center shadow-sm">
            <h1 className="text-2xl font-semibold">No filings found</h1>
            <p className="mt-2 text-sm text-muted">
              Load a file or go back to the sample to see a company&apos;s story.
            </p>
            {isCustom && (
              <button
                type="button"
                onClick={handleReset}
                className="mt-4 min-h-[44px] rounded-lg bg-accent px-4 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                Back to the sample
              </button>
            )}
          </section>
        )}

        <LoadData
          error={error}
          clearError={() => setError(null)}
          isCustom={isCustom}
          hasGoodView={story.hasFilings}
          showReset={story.hasFilings}
          onLoad={handleLoad}
          onReset={handleReset}
        />

        <footer className="border-t border-line pt-4 text-xs text-muted">
          Revenue and profit are in ₹ lakh; loans, allotments and capital are in ₹ (with lakh/crore equivalents where shown). Nothing leaves your browser.
        </footer>
      </main>
    </div>
  )
}
