import { useState } from 'react'
import { apiRequest } from '../auth/api.js'
import { Brand } from '../components/SiteShell.jsx'
import './AdminDashboard.css'

const sections = [
  ['dashboard', '▦', 'Dashboard', 'An overview of your platform.'],
  ['users', '♙', 'Users Management', 'View recently registered platform accounts.'],
  ['businesses', '▣', 'Businesses', 'View registered business accounts.'],
  ['services', '☷', 'Services', 'View services saved by businesses.'],
  ['products', '▤', 'Products', 'View products saved by businesses.'],
  ['enquiries', '✉', 'Enquiries', 'Manage and monitor platform enquiries.'],
  ['reviews', '☆', 'Reviews', 'Manage and moderate platform reviews.'],
  ['categories', '▧', 'Categories', 'Manage categories and subcategories.'],
  ['reports', '▥', 'Reports & Analytics', 'View platform insights and performance.'],
  ['cms', '▤', 'CMS Management', 'Manage website pages and content.'],
  ['promotions', '◇', 'Promotions & Offers', 'Manage promotions and offers.'],
  ['notifications', '♧', 'Notifications', 'Manage platform notifications.'],
  ['payments', '▣', 'Payments & Subscriptions', 'Manage transactions and subscriptions.'],
  ['settings', '⚙', 'Settings', 'Manage platform settings and preferences.'],
  ['support', '◎', 'Support & Help', 'Manage support tickets and help.'],
  ['audit', '▤', 'Audit Logs', 'View system activity.'],
]

const hrefFor = (id) => `/admin-dashboard?tab=${id}`
const displayDate = (value) => value ? new Date(`${value.replace(' ', 'T')}Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
const money = (value) => `₹${value.toLocaleString('en-IN')}`

function Metrics({ totals }) {
  const metrics = [['♙', 'Total Users', totals.users, 'blue'], ['▣', 'Total Businesses', totals.businesses, 'green'], ['☷', 'Total Services', totals.services, 'purple'], ['▤', 'Total Products', totals.products, 'orange'], ['✉', 'Total Enquiries', 'Unavailable', 'pink'], ['☆', 'Total Reviews', 'Unavailable', 'teal']]
  return <div className="admin-metrics">{metrics.map(([icon, label, value, tone]) => <div className="admin-metric" key={label}><span className={`admin-metric-icon ${tone}`} aria-hidden="true">{icon}</span><div><span>{label}</span><strong>{typeof value === 'number' ? value.toLocaleString('en-IN') : value}</strong></div></div>)}</div>
}

function Table({ title, columns, rows, search, empty }) {
  const filtered = rows.filter((row) => row.some((value) => String(value ?? '').toLowerCase().includes(search.trim().toLowerCase())))
  return <section className="admin-panel admin-table-panel"><div className="admin-panel-heading"><div><h2>{title}</h2><p>Showing {filtered.length} of {rows.length} recent records (up to 100).</p></div></div><div className="admin-table-scroll"><table><thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{filtered.map((row) => <tr key={row[0]}>{row.slice(1).map((value, index) => <td key={columns[index]}>{value || '—'}</td>)}</tr>)}</tbody></table></div>{filtered.length === 0 && <p className="admin-empty-row">{search ? 'No matching records in this recent preview.' : empty}</p>}</section>
}

function Accounts({ accounts, search }) {
  return <Table title="Recent Accounts" columns={['Name', 'Email', 'Role', 'Business', 'Joined']} rows={accounts.map((a) => [a.id, a.name, a.email, a.role, a.businessName, displayDate(a.createdAt)])} search={search} empty="No accounts found." />
}

function Businesses({ businesses, search }) {
  return <Table title="Recent Businesses" columns={['Business', 'Owner', 'Email', 'Category', 'Joined']} rows={businesses.map((b) => [b.id, b.businessName, b.name, b.email, b.category, displayDate(b.createdAt)])} search={search} empty="No businesses have registered yet." />
}

function Listings({ listings, type, search }) {
  return <Table title={`Recent ${type}`} columns={[type === 'Services' ? 'Service' : 'Product', 'Business', 'Category', 'Price', 'Status']} rows={listings.map((item) => [item.id, item.name, item.businessName, item.category, money(item.price), item.status])} search={search} empty={`No ${type.toLowerCase()} have been saved yet.`} />
}

function CreateAdmin({ onCreated }) {
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setError('')
    setMessage('')
    if (form.get('password') !== form.get('confirmPassword')) {
      setError('Passwords do not match.')
      return
    }
    setPending(true)
    try {
      const result = await apiRequest('/api/admin/accounts', {
        method: 'POST',
        body: JSON.stringify({ name: form.get('name'), email: form.get('email'), password: form.get('password') }),
      })
      onCreated(result.account)
      formElement.reset()
      setMessage('Admin account created. The new administrator can now log in.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }

  return <form className="admin-panel admin-create-form" onSubmit={submit}>
    <h2>Create admin account</h2>
    <p>Administrators have full admin access. Share credentials securely with the new administrator.</p>
    <div className="admin-create-fields">
      <label>Full name<input name="name" autoComplete="name" maxLength={100} required /></label>
      <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
      <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
    </div>
    {error && <p className="admin-form-error" role="alert">{error}</p>}
    {message && <p className="admin-form-success" role="status">{message}</p>}
    <button className="admin-create-button" type="submit" disabled={pending}>{pending ? 'Creating account…' : 'Create admin'}</button>
  </form>
}

function Overview({ data }) {
  return <><Metrics totals={data.totals} /><div className="admin-overview"><div><section className="admin-panel"><div className="admin-panel-heading"><div><h2>Platform Overview</h2><p>Current totals from registered accounts and saved listings.</p></div></div><div className="admin-overview-links">{[['users', 'Accounts', 'View recent accounts'], ['businesses', 'Businesses', 'View recent businesses'], ['services', 'Services', 'View saved services'], ['products', 'Products', 'View saved products']].map(([id, label, description]) => <a key={id} href={hrefFor(id)}><strong>{label}</strong><span>{description} →</span></a>)}</div></section><Accounts accounts={data.accounts.slice(0, 5)} search="" /></div><aside><section className="admin-panel"><h2>Recent Activity</h2><p>Activity tracking is not connected yet.</p></section><section className="admin-panel"><h2>System Overview</h2><p>Revenue, subscriptions and traffic analytics are not connected yet.</p></section><section className="admin-panel"><h2>Quick Actions</h2><div className="admin-quick-links"><a href={hrefFor('users')}>Manage users →</a><a href={hrefFor('businesses')}>View businesses →</a><a href={hrefFor('services')}>View services →</a><a href={hrefFor('support')}>Support & help →</a></div></section></aside></div></>
}

export function AdminDashboard({ data, onLogout, logoutError }) {
  const [search, setSearch] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [showCreateAdmin, setShowCreateAdmin] = useState(false)
  const [accounts, setAccounts] = useState(data.accounts)
  // The URL controls navigation only; the server independently checks the admin role.
  const requested = new URLSearchParams(window.location.search).get('tab') || 'dashboard'
  const active = sections.find(([id]) => id === requested) || sections[0]
  const [id, , label, description] = active
  const searchable = ['users', 'businesses', 'services', 'products'].includes(id)
  return <div className="admin-app">
    <aside className={`admin-sidebar${menuOpen ? ' admin-sidebar-open' : ''}`}><Brand inverse /><div className="admin-sidebar-account"><span>♛</span><div><strong>{data.user.name}</strong><small>Administrator</small></div></div><nav aria-label="Admin dashboard navigation">{sections.map(([key, icon, name]) => <a href={hrefFor(key)} key={key} className={id === key ? 'active' : ''} aria-current={id === key ? 'page' : undefined}><span aria-hidden="true">{icon}</span>{name}</a>)}</nav><a className="admin-website-link" href="/">View Website ↗</a></aside>
    <div className="admin-workspace"><header className="admin-topbar"><button className="admin-menu-toggle" type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label="Toggle navigation">☰</button><span className="admin-topbar-title">Admin Dashboard</span><div className="admin-account"><span className="admin-avatar">{data.user.name.charAt(0).toUpperCase()}</span><div><strong>{data.user.name}</strong><small>Administrator</small></div><button type="button" onClick={onLogout}>Log out</button></div></header>
      {logoutError && <p className="admin-error" role="alert">{logoutError}</p>}
      <main className="admin-content"><div className="admin-heading"><div><h1>{label}</h1><p>{id === 'dashboard' ? `Welcome back, ${data.user.name}. Here's what's happening on BizConnect India.` : description}</p></div>{id !== 'dashboard' && <a href={hrefFor('dashboard')}>Dashboard / {label}</a>}</div>
        {id === 'dashboard' ? <Overview data={{ ...data, accounts }} /> : searchable ? <>{id === 'users' && <><div className="admin-create-toolbar"><button className="admin-create-button" type="button" aria-expanded={showCreateAdmin} onClick={() => setShowCreateAdmin(!showCreateAdmin)}>{showCreateAdmin ? 'Close form' : '+ Create admin'}</button></div>{showCreateAdmin && <CreateAdmin onCreated={(account) => { setAccounts((previous) => [account, ...previous].slice(0, 100)); setSearch('') }} />}</>}<div className="admin-filter"><label htmlFor="admin-search">Search recent {label.toLowerCase()}</label><input id="admin-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name, category or details..." /></div>{id === 'users' ? <Accounts accounts={accounts} search={search} /> : id === 'businesses' ? <Businesses businesses={data.businesses} search={search} /> : <Listings listings={data[id]} type={label} search={search} />}</> : <section className="admin-panel admin-unavailable"><span aria-hidden="true">{active[1]}</span><h2>{label} is not connected yet</h2><p>This feature and its management actions are not available in the current application.</p><a href={hrefFor('dashboard')}>Back to dashboard →</a></section>}
      </main><footer className="admin-footer">© {new Date().getFullYear()} BizConnect India</footer>
    </div>
  </div>
}
