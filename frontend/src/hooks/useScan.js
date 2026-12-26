// The scan in progress. It lives above the pages, so switching page doesn't lose
// the file, the job description or a result that is still on its way.
import { useEffect, useRef, useState } from 'react'
import { apiErrorMessage } from '../lib/errors'
import { currentPath, navigate } from '../lib/router'
import { analyzeResume } from '../utils/api'

export const MIN_JD = 50
export const MAX_JD = 8000

export function useScan() {
  const [file, setFile] = useState(null)
  const [jd, setJd] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [unseen, setUnseen] = useState(false)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const submit = async () => {
    if (busy) return
    const description = jd.trim()
    if (!file) return setError('Add your resume as a PDF first.')
    if (description.length < MIN_JD) return setError('Paste the full job description, at least a few sentences.')

    setError('')
    setBusy(true)
    try {
      const data = await analyzeResume(file, description)
      if (!alive.current) return // signed out while waiting: never show this to anyone else
      setResult(data)
      if (currentPath() === '/') navigate('/report')
      else setUnseen(true)
    } catch (err) {
      if (alive.current) setError(apiErrorMessage(err))
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  /** Drop the report on screen if it was just deleted. No id means everything was. */
  const forget = (id) => setResult((current) => (!id || current?.id === id ? null : current))

  return { forget, file, setFile, jd, setJd, busy, error, setError, result, unseen, setUnseen, submit }
}
