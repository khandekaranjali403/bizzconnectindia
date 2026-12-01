import { useEffect, useState } from 'react'
import { apiRequest } from '../auth/api.js'
import { UserDashboard } from '../user-dashboard/UserDashboard.jsx'
import { BusinessDashboard } from '../business-dashboard/BusinessDashboard.jsx'
import { AdminDashboard } from '../admin-dashboard/AdminDashboard.jsx'

export function ProtectedDashboard({ role }) {
  const [state, setState] = useState({ loading: true })
  const [logoutError, setLogoutError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    apiRequest(`/api/dashboards/${role}`, { signal: controller.signal })
      .then((data) => setState({ data }))
      .catch((error) => {
        if (!controller.signal.aborted) setState({ error: error.message, status: error.status })
      })
    return () => controller.abort()
  }, [role])

  async function logout() {
    setLogoutError('')
    try {
      await apiRequest('/api/auth/logout', { method: 'POST', body: '{}' })
      window.location.assign('/login')
    } catch (error) {
      setLogoutError(error.message)
    }
  }

  if (state.loading) return <main className="dashboard-status">Checking your access…</main>
  if (state.error) return <main className="dashboard-status"><h1>Access unavailable</h1><p role="alert">{state.error}</p>{state.status === 401 && <a className="button button-primary" href={`/login?role=${role}`}>Go to login</a>} <a className="button button-outline" href="/">Go home</a></main>

  if (role === 'user') return <UserDashboard user={state.data.user} onLogout={logout} logoutError={logoutError} />
  if (role === 'business') return <BusinessDashboard user={state.data.user} onLogout={logout} logoutError={logoutError} />

  return <AdminDashboard data={state.data} onLogout={logout} logoutError={logoutError} />
}
