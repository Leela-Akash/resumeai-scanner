import axios from 'axios'
import { auth } from '../firebase/config'

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,
  // Render's free tier sleeps when idle; the first request can take ~50s to wake it.
  timeout: 120000,
})

// Attach the Firebase token to every request. History is read through the backend:
// the browser never talks to Firestore directly.
api.interceptors.request.use(async (config) => {
  const user = auth.currentUser
  if (user) {
    const token = await user.getIdToken()
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export async function analyzeResume(file, jobDescription) {
  const form = new FormData()
  form.append('resume', file)
  form.append('job_description', jobDescription)
  const { data } = await api.post('/api/analyze', form)
  return data
}

export async function getScans() {
  const { data } = await api.get('/api/history')
  return data
}

export const deleteScan = (id) => api.delete(`/api/history/${encodeURIComponent(id)}`)

export const deleteAllData = () => api.delete('/api/history')
