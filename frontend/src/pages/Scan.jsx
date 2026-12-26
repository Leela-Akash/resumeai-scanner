import { useEffect, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { ErrorNote, Spinner } from '../components/ui'
import { MAX_JD, MIN_JD } from '../hooks/useScan'
import { formatSize } from '../lib/format'

const MAX_BYTES = 5 * 1024 * 1024

const REJECTIONS = {
  'file-too-large': 'That file is over 5 MB. Export a smaller PDF.',
  'file-invalid-type': 'Only PDF files work. Export your resume as a PDF.',
  'too-many-files': 'Add one resume at a time.',
}

function Progress() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div role="status" className="rounded-lg bg-brand-tint px-4 py-3 text-sm">
      <p className="font-medium">Reading your resume, matching skills and reviewing your bullet points.</p>
      <p className="text-ink-soft" aria-hidden="true">
        {seconds}s
        {seconds >= 15 && ' · The server may be waking up. This can take up to a minute.'}
      </p>
    </div>
  )
}

export default function Scan({ scan }) {
  const { file, setFile, jd, setJd, busy, error, setError, submit } = scan

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    maxSize: MAX_BYTES,
    multiple: false,
    disabled: busy,
    onDrop: (accepted, rejected) => {
      if (accepted.length) {
        setFile(accepted[0])
        setError('')
      } else if (rejected.length) {
        setError(REJECTIONS[rejected[0].errors[0].code] ?? 'That file couldn’t be added.')
      }
    },
  })

  const onSubmit = (event) => {
    event.preventDefault()
    submit()
  }

  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">
        Check your resume against <span className="marked">one job</span>
      </h1>
      <p className="mt-2 text-ink-soft">Tailored checks work best, so run it for each job you apply to.</p>

      <form onSubmit={onSubmit} noValidate className="sheet mt-8 space-y-7 p-6 sm:p-8">
        <div>
          <p className="mb-2 font-semibold">1. Your resume</p>
          <div
            {...getRootProps({ role: 'button' })}
            className={`cursor-pointer rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
              isDragActive ? 'border-brand bg-brand-tint' : 'border-line hover:border-brand'
            }`}
          >
            <input {...getInputProps({ 'aria-label': 'Resume PDF' })} />
            {file ? (
              <p className="break-all font-semibold text-brand-dark">
                {file.name} <span className="font-normal text-ink-soft">({formatSize(file.size)})</span>
              </p>
            ) : (
              <p className="font-medium">Drop your PDF here, or click to choose it</p>
            )}
            <p className="mt-1 text-sm text-ink-soft">
              {file ? 'Click or drop another file to replace it.' : 'Text PDF, up to 5 MB and 5 pages. Scanned images can’t be read.'}
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="jd" className="mb-2 block font-semibold">
            2. The job description
          </label>
          <textarea
            id="jd"
            value={jd}
            onChange={(e) => setJd(e.target.value)}
            maxLength={MAX_JD}
            rows={9}
            aria-describedby="jd-help"
            placeholder="Paste the whole posting: role, responsibilities and requirements."
            className="w-full resize-y rounded-xl border border-line bg-paper p-4 leading-relaxed placeholder:text-ink-soft focus:border-brand"
          />
          <p id="jd-help" className="mt-1 flex justify-between text-sm text-ink-soft">
            <span>At least {MIN_JD} characters.</span>
            <span className="tabular-nums">
              {jd.length.toLocaleString('en-IN')} / {MAX_JD.toLocaleString('en-IN')}
            </span>
          </p>
        </div>

        {error && <ErrorNote>{error}</ErrorNote>}
        {busy && <Progress />}

        <button type="submit" disabled={busy} className="btn-primary w-full text-base">
          {busy && <Spinner className="h-4 w-4" />}
          {busy ? 'Analysing…' : 'Analyse my resume'}
        </button>
      </form>
    </div>
  )
}
