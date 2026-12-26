// Hash routing: GitHub Pages serves only index.html, so "#/history" survives a refresh
// where "/history" would 404.
import { useEffect, useState } from 'react'

export const currentPath = () => window.location.hash.replace(/^#/, '') || '/'

export function navigate(to) {
  window.location.hash = to
}

export function usePath() {
  const [path, setPath] = useState(currentPath)

  useEffect(() => {
    const onChange = () => {
      setPath(currentPath())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return path
}
