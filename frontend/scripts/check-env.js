// Runs before deploy. Vite lets .env.local and .env.production.local override .env,
// so check the value the build will really use.
import { loadEnv } from 'vite'

const url = loadEnv('production', process.cwd()).VITE_BACKEND_URL ?? ''

if (!/^https:\/\/(?!localhost|127\.)/.test(url)) {
  console.error(`Not deploying: VITE_BACKEND_URL is "${url}". It must be the public https address of the backend.`)
  process.exit(1)
}
console.log(`Backend for this build: ${url}`)
