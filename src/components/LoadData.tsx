import { useEffect, useRef, useState } from 'react'
import messyRawText from '../data/messy-sample.json?raw'
import { MAX_INPUT_BYTES } from '../logic/parse'

interface LoadDataProps {
  error: string | null
  clearError: () => void
  isCustom: boolean
  hasGoodView?: boolean
  showReset?: boolean
  onLoad: (text: string) => void
  onReset: () => void
}

export function LoadData({
  error,
  clearError,
  isCustom,
  hasGoodView = true,
  showReset = true,
  onLoad,
  onReset,
}: LoadDataProps) {
  const [paste, setPaste] = useState('')
  const [fileError, setFileError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const prevent = (e: DragEvent) => e.preventDefault()
    window.addEventListener('dragover', prevent)
    window.addEventListener('drop', prevent)
    return () => {
      window.removeEventListener('dragover', prevent)
      window.removeEventListener('drop', prevent)
    }
  }, [])

  async function handleFile(file: File | undefined) {
    if (!file) return
    setFileError(null)
    clearError()
    try {
      if (file.size > MAX_INPUT_BYTES) {
        setFileError('That file is too large. Please use a JSON file under 1 MB.')
        return
      }
      onLoad(await file.text())
    } catch {
      setFileError('Could not read that file. Please try a .json file.')
    } finally {
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const shownError = fileError ?? error

  return (
    <section
      id="load-data"
      aria-labelledby="load-heading"
      className="no-print scroll-mt-20 space-y-4 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6"
    >
      <div>
        <h2 id="load-heading" className="text-lg font-semibold">
          Try your own filings
        </h2>
        <p className="text-sm text-muted">
          Nothing is uploaded — your file is read only in this browser.
        </p>
      </div>

      {shownError && (
        <div role="alert" className="rounded-xl border border-loss bg-lossSoft p-3 text-sm text-loss">
          <p className="font-semibold">We could not show that input</p>
          <p className="mt-1">{shownError}</p>
          {hasGoodView && <p className="mt-1">Your last good view is still on the page.</p>}
        </div>
      )}

      <div className="space-y-3">
        <label
          onDragOver={(e) => {
            e.preventDefault()
            e.dataTransfer.dropEffect = 'copy'
            setIsDragging(true)
          }}
          onDragEnter={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsDragging(false)
            }
          }}
          onDrop={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragging(false)
            const file = e.dataTransfer.files?.[0]
            if (file) void handleFile(file)
          }}
          className={`flex min-h-[76px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-3 text-center text-sm transition focus-within:border-accent focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2 ${
            isDragging
              ? 'border-accent bg-accentSoft ring-2 ring-accent/30'
              : 'border-line bg-paper hover:border-accent'
          }`}
        >
          <span className="font-medium text-accent">
            Drag &amp; drop a .json file here, or click to browse
          </span>
          <span className="mt-0.5 text-xs text-muted">Under 1 MB · stays in your browser</span>
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">Try sample datasets:</span>
          <button
            type="button"
            onClick={() => {
              setPaste('')
              setFileError(null)
              clearError()
              onReset()
            }}
            className="min-h-[44px] rounded-lg border border-line bg-white px-3.5 text-xs font-medium text-ink hover:bg-paper"
          >
            Clean sample
          </button>
          <button
            type="button"
            onClick={() => {
              setPaste('')
              setFileError(null)
              clearError()
              onLoad(messyRawText)
            }}
            className="min-h-[44px] rounded-lg border border-line bg-white px-3.5 text-xs font-medium text-accent hover:bg-accentSoft"
          >
            Messy sample (unit + loan + gaps)
          </button>
          {isCustom && showReset && (
            <button
              type="button"
              onClick={() => {
                setPaste('')
                setFileError(null)
                clearError()
                onReset()
              }}
              className="min-h-[44px] rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink hover:bg-paper"
            >
              Back to the sample
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="paste-filings" className="block text-sm font-medium">
          Or paste JSON here
        </label>
        <textarea
          id="paste-filings"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          rows={4}
          spellCheck={false}
          placeholder='{ "company": "Your Company", "filings": [ ... ] }'
          className="w-full rounded-lg border border-line bg-paper p-3 font-mono text-sm text-ink focus:border-accent"
        />
        <button
          type="button"
          onClick={() => {
            setFileError(null)
            clearError()
            onLoad(paste)
          }}
          className="min-h-[44px] rounded-lg border border-accent bg-white px-4 text-sm font-medium text-accent hover:bg-accentSoft"
        >
          Show pasted filings
        </button>
      </div>
    </section>
  )
}
