import { useEffect, useRef } from 'react'
import { logout } from '../firebase/auth'
import { navigate } from '../lib/router'
import { GoogleSignIn, Logo } from './ui'

function NavLink({ to, current, children }) {
  return (
    <a
      href={`#${to}`}
      aria-current={current ? 'page' : undefined}
      className={`rounded-lg px-2.5 py-2 text-sm font-medium sm:px-3 ${
        current ? 'bg-brand-tint text-brand-dark' : 'text-ink-soft hover:text-ink'
      }`}
    >
      {children}
    </a>
  )
}

export default function Shell({ user, path, reportReady, children }) {
  const main = useRef(null)
  const shownPath = useRef(path)

  // Move focus to the new page, so keyboard and screen-reader users notice the change.
  useEffect(() => {
    if (shownPath.current === path) return
    shownPath.current = path
    main.current?.focus({ preventScroll: true })
  }, [path])

  const signOut = () => {
    navigate('/')
    logout()
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print border-b border-line">
        <div className="container-page flex h-16 items-center justify-between gap-2">
          <a href="#/" className="flex items-center gap-2 font-display text-lg font-semibold">
            <Logo />
            <span className={user ? 'max-[419px]:sr-only' : undefined}>GetShortlisted</span>
          </a>
          {user ? (
            <nav aria-label="Main" className="flex items-center gap-1">
              <NavLink to="/" current={path === '/'}>
                New scan
              </NavLink>
              <NavLink to="/history" current={path.startsWith('/history')}>
                History
              </NavLink>
              <button type="button" onClick={signOut} className="rounded-lg px-2.5 py-2 text-sm font-medium text-ink-soft hover:text-ink sm:px-3">
                Sign out
              </button>
            </nav>
          ) : (
            <GoogleSignIn label="Sign in" />
          )}
        </div>
        {reportReady && (
          <p role="status" className="bg-brand-tint py-2 text-center text-sm">
            Your report is ready.{' '}
            <a href="#/report" className="prose-link">
              View it
            </a>
          </p>
        )}
      </header>

      <main ref={main} tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>

      <footer className="no-print mt-16 border-t border-line py-8 text-sm text-ink-soft">
        <div className="container-page flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p>Scores are estimates to guide your edits, not a promise of an interview.</p>
          <a href="#/privacy" className="prose-link">
            Privacy and your data
          </a>
        </div>
      </footer>
    </div>
  )
}
