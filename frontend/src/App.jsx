import { useEffect } from 'react'
import Report from './components/Report'
import Shell from './components/Shell'
import { Loading } from './components/ui'
import { useAuth } from './hooks/useAuth'
import { useScan } from './hooks/useScan'
import { navigate, usePath } from './lib/router'
import History, { SavedReport } from './pages/History'
import Landing from './pages/Landing'
import Privacy from './pages/Privacy'
import Scan from './pages/Scan'

const TITLES = { '/report': 'Your report', '/history': 'History', '/privacy': 'Privacy' }

function CurrentReport({ scan }) {
  const { result, setUnseen, setJd } = scan

  useEffect(() => setUnseen(false), [setUnseen])

  const anotherJob = () => {
    setJd('')
    navigate('/')
  }

  return (
    <div className="container-page max-w-3xl py-10">
      <Report result={result} subtitle={result.id ? 'Saved to your history.' : 'This report couldn’t be saved to your history, so save a copy now.'} />
      <div className="no-print mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={anotherJob} className="btn-primary">
          Check another job
        </button>
        <button type="button" onClick={() => window.print()} className="btn-secondary">
          Save as PDF
        </button>
      </div>
    </div>
  )
}

/** Everything a signed-in user can see. */
function Workspace({ user, path }) {
  const scan = useScan()

  let page
  if (path === '/history') page = <History onDeleted={scan.forget} />
  else if (path.startsWith('/history/')) page = <SavedReport key={path} id={path.slice('/history/'.length)} />
  else if (path === '/privacy') page = <Privacy />
  else if (path === '/report' && scan.result) page = <CurrentReport scan={scan} />
  else page = <Scan scan={scan} />

  return (
    <Shell user={user} path={path} reportReady={scan.unseen && path !== '/report'}>
      {page}
    </Shell>
  )
}

export default function App() {
  const { user } = useAuth()
  const path = usePath()

  useEffect(() => {
    const title = TITLES[path.startsWith('/history') ? '/history' : path]
    document.title = title ? `${title} · GetShortlisted` : 'GetShortlisted: free resume ATS checker'
  }, [path])

  if (user === undefined) return <Loading label="Loading…" />
  if (!user) {
    return (
      <Shell user={null} path={path}>
        {path === '/privacy' ? <Privacy /> : <Landing />}
      </Shell>
    )
  }
  // Keyed by user: one account's file, job text and report can never reach the next one.
  return <Workspace key={user.uid} user={user} path={path} />
}
