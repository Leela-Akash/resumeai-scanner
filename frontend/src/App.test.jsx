// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import { analyzeResume, deleteScan, getScans } from './utils/api'

// A stand-in for Firebase sign-in that tests can switch between accounts.
const session = vi.hoisted(() => {
  const listeners = new Set()
  const store = {
    user: null,
    set(user) {
      store.user = user
      listeners.forEach((listener) => listener())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
  return store
})

vi.mock('./hooks/useAuth', async () => {
  const { useSyncExternalStore } = await import('react')
  return { useAuth: () => ({ user: useSyncExternalStore(session.subscribe, () => session.user) }) }
})
vi.mock('./firebase/auth', () => ({ signInWithGoogle: vi.fn(), logout: vi.fn(() => session.set(null)) }))
vi.mock('./utils/api', () => ({ analyzeResume: vi.fn(), getScans: vi.fn(), deleteScan: vi.fn(), deleteAllData: vi.fn() }))

const ALICE = { uid: 'alice' }
const BOB = { uid: 'bob' }
const REPORT = { id: 'r1', ats_score: 72, job_title: 'Secret Job For Alice', matched_keywords: [], missing_keywords: [], bullet_analysis: [] }
const JD = 'We are hiring a backend developer who knows Python, SQL and Docker very well.'

beforeEach(() => {
  window.scrollTo = () => {}
  window.location.hash = ''
  session.user = null
  vi.resetAllMocks()
})
afterEach(cleanup)

const signIn = (user) => act(() => session.set(user))

async function startScan(container) {
  const file = new File(['%PDF-1.4'], 'resume.pdf', { type: 'application/pdf' })
  await act(async () => {
    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file] } })
  })
  await screen.findByText('resume.pdf', { exact: false })
  fireEvent.change(screen.getByLabelText('2. The job description'), { target: { value: JD } })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Analyse my resume' }))
  })
}

it('shows visitors what the product does, and the privacy page', async () => {
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('shortlisted')
  await act(async () => {
    window.location.hash = '/privacy'
  })
  expect(await screen.findByRole('heading', { level: 1, name: 'Privacy and your data' })).toBeTruthy()
})

it('never shows one account’s report to the next person who signs in', async () => {
  analyzeResume.mockResolvedValue(REPORT)
  const { container } = render(<App />)
  await signIn(ALICE)
  await startScan(container)
  expect(await screen.findByRole('heading', { name: 'Secret Job For Alice' })).toBeTruthy()

  await signIn(null)
  await signIn(BOB)
  expect(screen.queryByText('Secret Job For Alice')).toBeNull()
  expect(screen.getByLabelText('2. The job description').value).toBe('')
})

it('throws away a result that arrives after its owner signed out', async () => {
  let finish
  analyzeResume.mockReturnValue(new Promise((resolve) => (finish = resolve)))
  const { container } = render(<App />)
  await signIn(ALICE)
  await startScan(container)

  await signIn(null)
  await signIn(BOB)
  await act(async () => finish(REPORT))
  expect(screen.queryByText('Secret Job For Alice')).toBeNull()
})

it('keeps the draft when you look at history and come back', async () => {
  getScans.mockResolvedValue([])
  render(<App />)
  await signIn(ALICE)
  fireEvent.change(screen.getByLabelText('2. The job description'), { target: { value: JD } })

  await act(async () => {
    window.location.hash = '/history'
  })
  expect(await screen.findByText('No reports yet')).toBeTruthy()
  await act(async () => {
    window.location.hash = '/'
  })
  expect((await screen.findByLabelText('2. The job description')).value).toBe(JD)
})

it('offers to delete stored details even with no reports', async () => {
  getScans.mockResolvedValue([])
  window.location.hash = '/history'
  render(<App />)
  await signIn(ALICE)
  expect(await screen.findByRole('button', { name: 'Delete all my data' })).toBeTruthy()
})

it('asks before deleting a report', async () => {
  getScans.mockResolvedValue([]).mockResolvedValueOnce([{ id: 'r1', ats_score: 72, jobTitle: 'Data Analyst', createdAt: '2026-12-01T00:00:00Z' }])
  deleteScan.mockResolvedValue()
  window.location.hash = '/history'
  render(<App />)
  await signIn(ALICE)

  fireEvent.click(await screen.findByRole('button', { name: /Delete report for Data Analyst/ }))
  expect(deleteScan).not.toHaveBeenCalled()
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))
  })
  expect(deleteScan).toHaveBeenCalledWith('r1')
  expect(await screen.findByText('No reports yet')).toBeTruthy()
})
