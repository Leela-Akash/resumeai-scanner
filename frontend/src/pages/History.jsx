import { useCallback, useEffect, useRef, useState } from 'react'
import Report from '../components/Report'
import { ErrorNote, Loading } from '../components/ui'
import { apiErrorMessage } from '../lib/errors'
import { formatDate, jobTitleOf, scoreTone } from '../lib/format'
import { deleteAllData, deleteScan, getScans } from '../utils/api'

const TONE = { good: 'bg-good-tint text-good', warn: 'bg-warn-tint text-warn', bad: 'bg-bad-tint text-bad' }

function useScans() {
  const [state, setState] = useState({ status: 'loading', scans: [], error: '' })

  const load = useCallback(async () => {
    setState({ status: 'loading', scans: [], error: '' })
    try {
      setState({ status: 'ready', scans: await getScans(), error: '' })
    } catch (err) {
      setState({ status: 'failed', scans: [], error: apiErrorMessage(err) })
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const update = (change) => setState((s) => ({ ...s, scans: change(s.scans) }))
  return { ...state, load, update }
}

function Failed({ error, onRetry }) {
  return (
    <div className="space-y-4">
      <ErrorNote>{error}</ErrorNote>
      <button type="button" onClick={onRetry} className="btn-secondary">
        Try again
      </button>
    </div>
  )
}

/** A two-step button, so one stray click never deletes anything. */
function ConfirmButton({ label, question, confirmLabel, ariaLabel, onConfirm }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const keep = useRef(null)
  const trigger = useRef(null)
  const wasAsking = useRef(false)

  // The button that had focus has just been replaced, so hand focus to its replacement.
  useEffect(() => {
    if (asking) keep.current?.focus()
    else if (wasAsking.current) trigger.current?.focus()
    wasAsking.current = asking
  }, [asking])

  if (!asking) {
    return (
      <button type="button" ref={trigger} onClick={() => setAsking(true)} aria-label={ariaLabel} className="btn-secondary">
        {label}
      </button>
    )
  }
  const confirm = async () => {
    setBusy(true)
    await onConfirm()
    setBusy(false)
    setAsking(false)
  }
  return (
    <span role="group" aria-label={question} className="flex flex-wrap items-center gap-2">
      <span className="text-sm">{question}</span>
      <button type="button" onClick={confirm} disabled={busy} className="btn-danger">
        {busy ? 'Deleting…' : confirmLabel}
      </button>
      <button type="button" onClick={() => setAsking(false)} disabled={busy} className="btn-secondary" ref={keep}>
        Keep
      </button>
    </span>
  )
}

export function SavedReport({ id }) {
  const { status, scans, error, load } = useScans()
  if (status === 'loading') return <Loading label="Opening your report…" />

  const scan = scans.find((s) => s.id === id)
  return (
    <div className="container-page max-w-3xl py-10">
      <a href="#/history" className="prose-link no-print text-sm">
        ← All reports
      </a>
      <div className="mt-4">
        {status === 'failed' && <Failed error={error} onRetry={load} />}
        {status === 'ready' && !scan && <p>That report no longer exists.</p>}
        {scan && (
          <>
            <Report result={scan} subtitle={formatDate(scan.createdAt)} />
            <button type="button" onClick={() => window.print()} className="btn-secondary no-print mt-6">
              Save as PDF
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default function History({ onDeleted = () => {} }) {
  const { status, scans, error, load, update } = useScans()
  const [notice, setNotice] = useState('')
  const [problem, setProblem] = useState('')
  const heading = useRef(null)

  const remove = async (scan) => {
    setProblem('')
    try {
      await deleteScan(scan.id)
      update((list) => list.filter((s) => s.id !== scan.id))
      onDeleted(scan.id)
      setNotice('Report deleted.')
      heading.current?.focus() // the row that had focus is gone
      if (scans.length === 1) load() // there may be older reports beyond the latest 50
    } catch (err) {
      setProblem(apiErrorMessage(err))
    }
  }

  const removeAll = async () => {
    setProblem('')
    try {
      await deleteAllData()
      update(() => [])
      onDeleted()
      setNotice('All your saved reports and profile details are deleted.')
      heading.current?.focus()
    } catch (err) {
      setProblem(apiErrorMessage(err))
    }
  }

  return (
    <div className="container-page max-w-3xl py-10">
      <h1 ref={heading} tabIndex={-1} className="font-display text-3xl font-semibold focus:outline-none">
        Your reports
      </h1>
      {scans.length >= 50 && <p className="mt-1 text-sm text-ink-soft">Showing your latest 50.</p>}
      <p role="status" className="mt-2 text-sm text-good">
        {notice}
      </p>
      {problem && <ErrorNote>{problem}</ErrorNote>}

      <div className="mt-6">
        {status === 'loading' && <Loading label="Loading your reports. The server may take a moment to wake." />}
        {status === 'failed' && <Failed error={error} onRetry={load} />}
        {status === 'ready' && scans.length === 0 && (
          <div className="sheet p-8 text-center">
            <p className="font-semibold">No reports yet</p>
            <p className="mt-1 text-sm text-ink-soft">Each resume you check is saved here so you can compare versions.</p>
            <a href="#/" className="btn-primary mt-5">
              Check a resume
            </a>
          </div>
        )}
        {scans.length > 0 && (
          <>
            <ul className="space-y-3">
              {scans.map((scan) => {
                const title = jobTitleOf(scan)
                const date = formatDate(scan.createdAt)
                return (
                  <li key={scan.id} className="sheet flex flex-wrap items-center gap-4 p-4 sm:p-5">
                    <span className={`flex h-12 w-12 items-center justify-center rounded-lg font-display text-xl font-semibold ${TONE[scoreTone(scan.ats_score)]}`}>
                      <span className="sr-only">Score </span>
                      {scan.ats_score}
                    </span>
                    <div className="min-w-0 flex-1 basis-[calc(100%-4rem)] sm:basis-0">
                      <p className="break-words font-semibold">{title}</p>
                      <p className="text-sm text-ink-soft">{date}</p>
                    </div>
                    <a href={`#/history/${scan.id}`} aria-label={`Open report for ${title}, ${date}`} className="btn-primary">
                      Open
                    </a>
                    <ConfirmButton
                      label="Delete"
                      ariaLabel={`Delete report for ${title}, ${date}`}
                      question="Delete this report?"
                      confirmLabel="Yes, delete"
                      onConfirm={() => remove(scan)}
                    />
                  </li>
                )
              })}
            </ul>
          </>
        )}
        {/* Shown with no reports too: name, email and photo are stored from the first scan attempt. */}
        {status === 'ready' && (
          <div className="mt-10 border-t border-line pt-6">
            <ConfirmButton
              label="Delete all my data"
              question="Delete every saved report and your stored name, email and photo? This can’t be undone."
              confirmLabel="Delete everything"
              onConfirm={removeAll}
            />
          </div>
        )}
      </div>
    </div>
  )
}
