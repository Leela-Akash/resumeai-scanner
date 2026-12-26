// Turn API and sign-in failures into sentences a person can act on.

export function apiErrorMessage(error) {
  const status = error?.response?.status
  const detail = error?.response?.data?.detail

  if (!error?.response) {
    return 'We couldn’t reach the server. Check your connection and try again. After a quiet spell the server can take up to a minute to wake.'
  }
  if (status === 429 && error.response.data?.error?.includes('day')) {
    return 'You’ve reached today’s scan limit. It frees up within 24 hours.'
  }
  if (status === 429) return 'That’s a lot of requests in a short time. Wait a minute, then try again.'
  if (detail === 'FREE_LIMIT_REACHED') return 'You’ve used all your free scans.'
  if (status === 401 || detail === 'Not authenticated') {
    return 'Your sign-in has expired. Sign out, sign in again and retry.'
  }
  if (status >= 500 && status !== 503) return 'Something broke on our side. Please try again.'
  // The backend's own messages are written for users. Validation errors arrive as arrays.
  return typeof detail === 'string' ? detail : 'Something went wrong. Please try again.'
}

/** Returns '' when there is nothing to show (the user closed the popup). */
export function signInErrorMessage(error) {
  switch (error?.code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return ''
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.'
    case 'auth/network-request-failed':
      return 'Sign-in needs a connection. Check your network and try again.'
    default:
      return 'Sign-in didn’t work. Please try again.'
  }
}
