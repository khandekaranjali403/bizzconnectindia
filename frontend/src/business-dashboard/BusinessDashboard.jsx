import { useEffect, useState } from 'react'
import { apiRequest } from '../auth/api.js'
import { Brand } from '../components/SiteShell.jsx'
import { BusinessCatalog, Metric } from './BusinessCatalog.jsx'
import './BusinessDashboard.css'

const groups = [
  ['MAIN', [['dashboard', '⌂', 'Dashboard']]],
  ['MY BUSINESS', [['profile', '♙', 'Profile'], ['details', '▣', 'Business Details'], ['services', '⚒', 'Services'], ['products', '▤', 'Products'], ['gallery', '▧', 'Gallery'], ['reviews', '☆', 'Reviews'], ['leads', '♧', 'Leads / Enquiries'], ['messages', '✉', 'Messages']]],
  ['MARKETING', [['promote', '➤', 'Promote Business']]],
  ['ANALYTICS', [['insights', '▥', 'Insights'], ['reports', '▤', 'Reports']]],
  ['ACCOUNT', [['billing', '♧', 'Subscription & Billing'], ['settings', '⚙', 'Settings'], ['team', '♙', 'Team & Permissions']]],
]
const tabs = groups.flatMap(([, items]) => items)
const hrefFor = (tab) => `/business-dashboard?tab=${tab}`

function Logo({ name }) {
  const initials = (name || 'Business').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return <span className="business-logo" aria-hidden="true">{initials}</span>
}

function Overview({ profile }) {
  const [counts, setCounts] = useState({ loading: true })
  useEffect(() => {
    const controller = new AbortController()
    Promise.all(['service', 'product'].map((type) => apiRequest(`/api/business/listings/${type}`, { signal: controller.signal })))
      .then(([services, products]) => setCounts({ services: services.listings.length, products: products.listings.length }))
      .catch((error) => { if (!controller.signal.aborted) setCounts({ error: error.message }) })
    return () => controller.abort()
  }, [])
  const value = (type) => counts.loading ? '—' : counts.error ? 'Unavailable' : counts[type]
  return <>
    <div className="business-page-heading"><div><p className="business-eyebrow">YOUR BUSINESS AT A GLANCE</p><h1>Welcome back, {profile.name}</h1><p>Manage your business information and listings from one place.</p></div></div>
    <div className="business-metrics">
      <Metric icon="⚒" label="Services" value={value('services')} />
      <Metric icon="▤" label="Products" value={value('products')} tone="blue" />
      <Metric icon="✉" label="Enquiries" value="Unavailable" tone="orange" />
      <Metric icon="◉" label="Profile views" value="Unavailable" tone="purple" />
    </div>
    {counts.error && <p className="form-error" role="alert">{counts.error}</p>}
    <div className="business-overview-grid">
      <section className="business-panel"><div className="business-panel-header"><div><h2>Business Profile</h2><p>Your business account information</p></div><a href={hrefFor('profile')}>View profile →</a></div><div className="business-overview-profile"><Logo name={profile.businessName} /><div><h3>{profile.businessName}</h3><p>{profile.category || 'Add your business category'}</p><small>{profile.email}</small></div></div><a className="button button-outline" href={hrefFor('details')}>Edit business details</a></section>
      <section className="business-panel"><div className="business-panel-header"><div><h2>Business Details</h2><p>Manage your business information</p></div></div><dl className="business-details-list"><div><dt>Business name</dt><dd>{profile.businessName}</dd></div><div><dt>Owner</dt><dd>{profile.name}</dd></div><div><dt>Email</dt><dd>{profile.email}</dd></div><div><dt>Phone</dt><dd>{profile.phone || 'Not added'}</dd></div></dl><a href={hrefFor('details')}>View all details →</a></section>
      <section className="business-panel business-quick-actions"><div className="business-panel-header"><div><h2>Quick Actions</h2><p>Manage your business</p></div></div><a href={hrefFor('services')}>⚒ &nbsp; Manage services →</a><a href={hrefFor('products')}>▤ &nbsp; Manage products →</a><a href={hrefFor('gallery')}>▧ &nbsp; Manage gallery →</a><a href={hrefFor('leads')}>✉ &nbsp; View enquiries →</a></section>
      <section className="business-panel"><div className="business-panel-header"><div><h2>Services</h2><p>Manage your services</p></div><a href={hrefFor('services')}>View all →</a></div><p className="business-overview-summary">{counts.loading ? 'Loading…' : counts.error ? 'Service count unavailable.' : `${counts.services} saved service${counts.services === 1 ? '' : 's'}`}</p><a className="business-outline-action" href={hrefFor('services')}>＋ Manage services</a></section>
      <section className="business-panel"><div className="business-panel-header"><div><h2>Products</h2><p>Manage your products</p></div><a href={hrefFor('products')}>View all →</a></div><p className="business-overview-summary">{counts.loading ? 'Loading…' : counts.error ? 'Product count unavailable.' : `${counts.products} saved product${counts.products === 1 ? '' : 's'}`}</p><a className="business-outline-action" href={hrefFor('products')}>＋ Manage products</a></section>
      <section className="business-panel"><div className="business-panel-header"><div><h2>Business performance</h2><p>Insights and activity</p></div></div><div className="business-empty compact"><span>▥</span><p>Performance data is not connected yet.</p></div><a href={hrefFor('insights')}>View insights →</a></section>
    </div>
  </>
}

function Profile({ profile }) {
  return <>
    <div className="business-page-heading"><div><h1>Profile</h1><p>Manage your personal and business profile information.</p></div><a className="button button-primary" href={hrefFor('details')}>✎ Edit profile</a></div>
    <section className="business-panel business-profile-card"><Logo name={profile.businessName} /><div><p className="business-eyebrow">BUSINESS PROFILE</p><h2>{profile.businessName}</h2><p>{profile.category || 'Business category not added'}</p><p>✉ &nbsp;{profile.email}</p><p>♙ &nbsp;{profile.name}</p></div></section>
    <div className="business-two-columns"><section className="business-panel"><div className="business-panel-header"><div><h2>About Business</h2><p>Business contact information</p></div><a href={hrefFor('details')}>Edit →</a></div><p>{profile.description || 'No business description has been added yet.'}</p><dl className="business-details-list"><div><dt>Email</dt><dd>{profile.email}</dd></div><div><dt>Phone</dt><dd>{profile.phone || 'Not added'}</dd></div><div><dt>Website</dt><dd>{profile.website || 'Not added'}</dd></div></dl></section><section className="business-panel"><h2>Business account</h2><p>Your account information is private. Public business profiles are not connected yet.</p><a href={hrefFor('details')}>Update business details →</a></section></div>
  </>
}

function BusinessDetails({ profile, onUpdate }) {
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [pending, setPending] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaved(false)
    setPending(true)
    const form = Object.fromEntries(new FormData(event.currentTarget).entries())
    try {
      const result = await apiRequest('/api/business/profile', { method: 'PUT', body: JSON.stringify(form) })
      onUpdate(result.profile)
      setSaved(true)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }
  return <>
    <div className="business-page-heading"><div><h1>Business Details</h1><p>Manage your business information and keep it up to date.</p></div></div>
    <div className="business-two-columns">
      <form className="business-panel business-details-form" onSubmit={submit}>
        <h2>Basic Information</h2>
        <div className="business-form-grid">
          <label className="field"><span>Business name *</span><input name="businessName" maxLength={100} defaultValue={profile.businessName} required /></label>
          <label className="field"><span>Owner name *</span><input name="name" maxLength={100} defaultValue={profile.name} required /></label>
          <label className="field"><span>Business category</span><input name="category" maxLength={100} defaultValue={profile.category} placeholder="Enter your category" /></label>
          <label className="field"><span>Phone number</span><input name="phone" type="tel" maxLength={30} defaultValue={profile.phone} placeholder="Enter phone number" /></label>
          <label className="field"><span>Business email</span><input value={profile.email} disabled /></label>
          <label className="field"><span>Website</span><input name="website" type="url" maxLength={250} defaultValue={profile.website} placeholder="https://example.com" /></label>
          <label className="field business-full-field"><span>Short description</span><textarea name="description" rows="4" maxLength={500} defaultValue={profile.description} placeholder="Tell customers about your business" /></label>
        </div>
        <p className="business-note">Email changes, business hours, documents and public profiles are not available yet.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        {saved && <p className="business-success" role="status">Business details saved.</p>}
        <button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</button>
      </form>
      <aside className="business-panel"><h2>Business Profile</h2><p>Update your details to keep your account information accurate.</p><div className="business-preview"><Logo name={profile.businessName} /><strong>{profile.businessName}</strong><small>{profile.email}</small></div><p className="business-note">Logo uploads and verification are not available yet.</p></aside>
    </div>
  </>
}

const unavailable = {
  gallery: ['Gallery', 'Manage photos of your business, products and services.', '▧', 'Gallery uploads are not available yet.'],
  reviews: ['Reviews', 'Manage customer reviews and responses.', '☆', 'Reviews are not connected yet.'],
  leads: ['Leads / Enquiries', 'Manage customer leads and enquiries.', '♧', 'Enquiry management is not connected yet.'],
  messages: ['Messages', 'Manage your conversations with customers.', '✉', 'Messaging is not available yet.'],
  promote: ['Promote Business', 'Reach more customers with business promotions.', '➤', 'Campaigns and advertising are not available yet.'],
  insights: ['Insights', 'Track performance, audience engagement and business growth.', '▥', 'Business insights are not connected yet.'],
  reports: ['Reports', 'Find reports about your business performance.', '▤', 'Reports are not available yet.'],
  billing: ['Subscription & Billing', 'Manage your plans, payments and invoices.', '♧', 'Subscriptions and billing are not available yet.'],
  team: ['Team & Permissions', 'Manage team members, roles and access.', '♙', 'Team invitations and permissions are not available yet.'],
}

function Unavailable({ tab }) {
  const [title, description, icon, message] = unavailable[tab]
  return <><div className="business-page-heading"><div><h1>{title}</h1><p>{description}</p></div></div><section className="business-panel business-empty"><span>{icon}</span><h2>{message}</h2><p>This feature has not been connected to your business account.</p><a className="button button-outline" href="/contact">Contact support</a></section></>
}

function Settings({ profile }) {
  return <><div className="business-page-heading"><div><h1>Settings</h1><p>Manage your account and business information.</p></div></div><div className="business-two-columns"><section className="business-panel"><h2>General settings</h2><dl className="business-details-list"><div><dt>Business name</dt><dd>{profile.businessName}</dd></div><div><dt>Owner</dt><dd>{profile.name}</dd></div><div><dt>Email</dt><dd>{profile.email}</dd></div></dl><a href={hrefFor('details')}>Edit business details →</a></section><section className="business-panel"><h2>Account & security</h2><p>Password changes and notification preferences are not available yet.</p><a href="/privacy">View privacy policy →</a></section><section className="business-panel"><h2>Team & Permissions</h2><p>Manage access to your business account.</p><a href={hrefFor('team')}>View team settings →</a></section><section className="business-panel"><h2>Support</h2><p>Need help with your business account?</p><a href="/contact">Contact support →</a></section></div></>
}

export function BusinessDashboard({ user, onLogout, logoutError }) {
  const [profileState, setProfileState] = useState({ loading: true })
  const requested = new URLSearchParams(window.location.search).get('tab') || 'dashboard'
  const active = tabs.some(([id]) => id === requested) ? requested : 'dashboard'
  useEffect(() => {
    const controller = new AbortController()
    apiRequest('/api/business/profile', { signal: controller.signal })
      .then((result) => setProfileState({ profile: result.profile }))
      .catch((error) => { if (!controller.signal.aborted) setProfileState({ error: error.message }) })
    return () => controller.abort()
  }, [])

  const profile = profileState.profile
  const name = profile?.businessName || user.businessName
  return <div className="business-app">
    <aside className="business-sidebar"><Brand inverse /><div className="business-sidebar-account"><Logo name={name} /><div><strong>{name}</strong><small>Business account</small></div></div><nav aria-label="Business dashboard navigation">{groups.map(([group, items]) => <div className="business-nav-group" key={group}><p>{group}</p>{items.map(([id, icon, label]) => <a key={id} href={hrefFor(id)} className={id === active ? 'active' : ''} aria-current={id === active ? 'page' : undefined}><span aria-hidden="true">{icon}</span>{label}</a>)}</div>)}<div className="business-nav-group"><button type="button" onClick={onLogout}><span>⇥</span>Log out</button></div></nav><div className="business-sidebar-help"><strong>Need help?</strong><small>We’re here to help you.</small><a href="/contact">Contact support</a></div></aside>
    <div className="business-workspace"><header className="business-topbar"><div><strong>BizConnect <span>India</span></strong><small>Business Dashboard</small></div><div className="business-topbar-account"><a href={hrefFor('profile')} aria-label="View business profile"><Logo name={name} /><span><strong>{name}</strong><small>{profile?.name || user.name}</small></span></a><button type="button" onClick={onLogout}>Log out</button></div></header>
      {logoutError && <p className="form-error business-global-error" role="alert">{logoutError}</p>}
      <main className="business-content">
        {profileState.loading ? <p>Loading business account…</p> : profileState.error ? <div className="business-panel"><h1>Business account unavailable</h1><p className="form-error" role="alert">{profileState.error}</p><p>Ensure the backend is running and restart it after updating the application.</p></div> : active === 'dashboard' ? <Overview profile={profile} /> : active === 'profile' ? <Profile profile={profile} /> : active === 'details' ? <BusinessDetails profile={profile} onUpdate={(updated) => setProfileState({ profile: updated })} /> : active === 'services' || active === 'products' ? <BusinessCatalog key={active} type={active === 'services' ? 'service' : 'product'} /> : active === 'settings' ? <Settings profile={profile} /> : <Unavailable tab={active} />}
      </main><footer className="business-footer">© {new Date().getFullYear()} BizConnect India. All rights reserved.</footer>
    </div>
  </div>
}
