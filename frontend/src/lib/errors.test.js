import { expect, it } from 'vitest'
import { apiErrorMessage, signInErrorMessage } from './errors'

const failure = (status, detail) => ({ response: { status, data: { detail } } })

it('explains failures in plain words', () => {
  expect(apiErrorMessage(new Error('Network Error'))).toContain('couldn’t reach the server')
  expect(apiErrorMessage(failure(429))).toContain('Wait a minute')
  expect(apiErrorMessage({ response: { status: 429, data: { error: 'Rate limit exceeded: 30 per 1 day' } } })).toContain('today')
  expect(apiErrorMessage(failure(403, 'FREE_LIMIT_REACHED'))).toContain('free scans')
  expect(apiErrorMessage(failure(401, 'Invalid or expired token'))).toContain('sign-in has expired')
  expect(apiErrorMessage(failure(500, 'Internal server error'))).toContain('our side')
  expect(apiErrorMessage(failure(422, 'This PDF is password-protected.'))).toBe('This PDF is password-protected.')
  expect(apiErrorMessage(failure(422, [{ msg: 'field required' }]))).toBe('Something went wrong. Please try again.')
})

it('stays quiet when someone just closes the Google window', () => {
  expect(signInErrorMessage({ code: 'auth/popup-closed-by-user' })).toBe('')
  expect(signInErrorMessage({ code: 'auth/popup-blocked' })).toContain('pop-ups')
})
