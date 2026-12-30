import { useRef, useState } from 'react'
import { MAX_INPUT_BYTES } from '../logic/parse'

interface LoadDataProps {
  error: string | null
  clearError: () => void
  isCustom: boolean
  showReset?: boolean
  onLoad: (text: string) => void
  onReset: () => void
}

export function LoadData({
  error,
  clearError,
  isCustom,
  showReset = true,
  onLoad,
  onReset,
}: LoadDataProps) {
  const [paste, setPaste] = useState('')
  const [fileError, setFileError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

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
    <section aria-labelledby="load-heading" className="space-y-4 rounded-2xl border border-line bg-white p-4 sm:p-6">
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
          <p className="mt-1">Your last good view is still on the page.</p>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <label className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:opacity-90">
          Choose a .json file
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
        </label>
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
          className="w-full rounded-lg border border-line bg-paper p-3 font-mono text-sm text-ink focus:border-accent focus:outline-none"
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
