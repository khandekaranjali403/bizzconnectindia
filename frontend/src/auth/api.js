export async function apiRequest(url, options = {}) {
  let response
  try {
    response = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
      credentials: 'same-origin',
    })
  } catch {
    throw new Error('Unable to connect to the authentication server. Please try again.')
  }
  let data
  try {
    data = await response.json()
  } catch {
    throw new Error('The server returned an invalid response. Please try again.')
  }
  if (!response.ok) {
    const error = new Error(data.error || 'The request could not be completed.')
    error.status = response.status
    throw error
  }
  return data
}

export function dashboardPath(role) {
  const paths = {
    user: '/user-dashboard',
    business: '/business-dashboard',
    admin: '/admin-dashboard',
  }
  if (!Object.hasOwn(paths, role)) throw new Error('Unknown account role.')
  return paths[role]
}
