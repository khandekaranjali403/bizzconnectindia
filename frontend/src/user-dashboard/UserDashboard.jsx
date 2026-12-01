import { useState } from 'react'
import { apiRequest } from '../auth/api.js'
import { Brand } from '../components/SiteShell.jsx'
import { AddressTab } from './AddressTab.jsx'
import './UserDashboard.css'

const accountTabs = [
  ['profile', '♙', 'My Profile'],
  ['messages', '☏', 'Messages'],
  ['enquiries', '▤', 'My Enquiries'],
  ['reviews', '☆', 'My Reviews'],
  ['favourites', '♡', 'Favourites'],
  ['addresses', '⌖', 'My Addresses'],
  ['notifications', '♧', 'Notifications'],
]

const settingsTabs = [['settings', '⚙', 'Account & Settings']]
const supportTabs = [['help', '?', 'Help Center'], ['faqs', 'ⓘ', 'FAQs']]
const tabs = [...accountTabs, ...settingsTabs, ...supportTabs]

function Avatar({ name }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return <span className="profile-avatar" aria-hidden="true">{initials}</span>
}

function SidebarGroup({ title, items, active }) {
  return <div className="profile-nav-group"><p>{title}</p>{items.map(([id, icon, label]) => <a key={id} href={`/user-dashboard?tab=${id}`} className={active === id ? 'active' : ''} aria-current={active === id ? 'page' : undefined}><span aria-hidden="true">{icon}</span>{label}</a>)}</div>
}

function ProfileForm({ user, onUpdate, onCancel }) {
  const [name, setName] = useState(user.name)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function save(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const result = await apiRequest('/api/user/profile', { method: 'PATCH', body: JSON.stringify({ name }) })
      onUpdate(result.user)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }

  return <form className="profile-edit-form" onSubmit={save}>
    <h3>Edit your profile</h3>
    <label className="field"><span>Full name</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required /></label>
    <label className="field"><span>Email address</span><input value={user.email} disabled /></label>
    <small>Email changes are not available yet.</small>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="profile-actions"><button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</button><button className="button button-outline" type="button" onClick={onCancel}>Cancel</button></div>
  </form>
}

function ProfileOverview({ user, onUpdate }) {
  const [editing, setEditing] = useState(false)
  return <>
    <section className="profile-hero-card">
      <div className="profile-cover"><span>✦ &nbsp; DISCOVER MORE, NEAR YOU</span></div>
      <div className="profile-identity">
        <Avatar name={user.name} />
        <div className="profile-identity-copy"><p className="profile-label">YOUR BIZCONNECT ACCOUNT</p><h1>{user.name}</h1><p>✉ &nbsp;{user.email}</p><span className="profile-member">User account</span></div>
        <button type="button" className="button button-outline" onClick={() => setEditing(true)}>✎ &nbsp; Edit profile</button>
      </div>
      {editing && <ProfileForm user={user} onCancel={() => setEditing(false)} onUpdate={(updated) => { onUpdate(updated); setEditing(false) }} />}
    </section>
    <div className="profile-welcome"><div><p className="profile-label">YOUR SPACE, ALL IN ONE PLACE</p><h2>Welcome back, {user.name.split(' ')[0]}.</h2><p>Everything you need to connect with local businesses starts here.</p></div><a className="button button-primary" href="/search">Explore businesses →</a></div>
    <div className="profile-overview-grid">
      <OverviewCard title="My Enquiries" icon="▤" tab="enquiries" text="Keep track of your requests in one place." />
      <OverviewCard title="Messages" icon="☏" tab="messages" text="Find your conversations with businesses." />
      <OverviewCard title="My Reviews" icon="☆" tab="reviews" text="View the experiences you have shared." />
      <OverviewCard title="Favourites" icon="♡" tab="favourites" text="Find the businesses and products you love." />
      <OverviewCard title="My Addresses" icon="⌖" tab="addresses" text="Manage your saved locations." />
      <OverviewCard title="Account & Settings" icon="⚙" tab="settings" text="Review your account information." />
    </div>
    <div className="profile-help-banner"><div><strong>Need a hand?</strong><p>Explore our help center or get in touch with the support team.</p></div><a className="button button-outline" href="/user-dashboard?tab=help">Visit Help Center →</a></div>
  </>
}

function OverviewCard({ title, icon, tab, text }) {
  return <section className="profile-panel overview-card"><span className="profile-icon">{icon}</span><h2>{title}</h2><p>{text}</p><a href={`/user-dashboard?tab=${tab}`}>View {title.toLowerCase()} →</a></section>
}

const unavailableTabs = {
  messages: ['Messages', 'All your conversations in one place.', '☏', 'Messaging is not available yet.'],
  enquiries: ['My Enquiries', 'Track your enquiries and their status in one place.', '▤', 'Enquiry tracking is not available yet.'],
  reviews: ['My Reviews', 'Manage the reviews you have shared.', '☆', 'Review management is not available yet.'],
  favourites: ['Favourites', 'Your saved businesses, services and products.', '♡', 'Saving favourites is not available yet.'],
  notifications: ['Notifications', 'Stay updated with important activities.', '♧', 'Notifications are not available yet.'],
}

function UnavailableTab({ tab }) {
  const [title, description, icon, message] = unavailableTabs[tab]
  return <><div className="profile-page-heading"><div><h1>{title}</h1><p>{description}</p></div></div><div className="profile-empty"><span className="profile-icon">{icon}</span><h2>{message}</h2><p>This feature has not been connected to your account yet.</p><a className="button button-outline" href="/search">Explore businesses</a></div></>
}

function SettingsTab({ user, onUpdate }) {
  const [editing, setEditing] = useState(false)
  return <><div className="profile-page-heading"><div><h1>Account & Settings</h1><p>Manage your account details and find support.</p></div></div><div className="profile-settings-grid">
    <section className="profile-panel"><div className="profile-section-title"><span className="profile-icon">♙</span><h2>Account details</h2></div><p><strong>{user.name}</strong><br />{user.email}</p><button className="button button-outline" type="button" onClick={() => setEditing(true)}>Edit profile</button>{editing && <ProfileForm user={user} onCancel={() => setEditing(false)} onUpdate={(updated) => { onUpdate(updated); setEditing(false) }} />}</section>
    <section className="profile-panel"><div className="profile-section-title"><span className="profile-icon">◈</span><h2>Privacy & security</h2></div><p>Review how BizConnect handles your information.</p><a href="/privacy">Read privacy policy →</a><p className="profile-muted-note">Password changes and notification preferences are not available yet.</p></section>
    <section className="profile-panel"><div className="profile-section-title"><span className="profile-icon">☏</span><h2>Help & support</h2></div><p>Find answers or contact our support team.</p><a href="/user-dashboard?tab=help">Go to Help Center →</a></section>
  </div></>
}

function HelpTab() {
  return <><div className="profile-page-heading"><div><h1>Help Center</h1><p>Find answers and learn how to use BizConnect India.</p></div></div><section className="profile-help-hero"><div><p className="profile-label">WE’RE HERE FOR YOU</p><h2>How can we help you?</h2><p>Browse common questions or contact our support team.</p><a className="button button-primary" href="/user-dashboard?tab=faqs">Browse FAQs →</a></div><span aria-hidden="true">?</span></section><div className="profile-overview-grid"><OverviewCard title="Getting started" icon="♙" tab="faqs" text="Learn the basics of your account." /><OverviewCard title="Search & discover" icon="⌕" tab="faqs" text="Find businesses and services near you." /><OverviewCard title="Account & settings" icon="◈" tab="settings" text="Review your account information." /></div><div className="profile-help-banner"><div><strong>Still need help?</strong><p>Contact support for assistance.</p></div><a className="button button-outline" href="/contact">Contact support →</a></div></>
}

const questions = [
  ['How do I create an account?', 'Choose Register, select a user or business account, and complete the registration form.'],
  ['How do I find businesses and services?', 'Use search to explore businesses and services near you.'],
  ['How do I update my profile?', 'Open My Profile or Account & Settings and select Edit profile.'],
  ['Can I change my password?', 'Password changes and password recovery are not available yet.'],
  ['How do I contact support?', 'Visit the Contact Us page to find support options.'],
]

function FaqTab() {
  const [search, setSearch] = useState('')
  const results = questions.filter(([question, answer]) => `${question} ${answer}`.toLowerCase().includes(search.toLowerCase()))
  return <><div className="profile-page-heading"><div><h1>FAQs</h1><p>Find quick answers to common questions about BizConnect India.</p></div></div><section className="profile-faq-search"><div><span className="profile-icon">?</span><div><h2>Have a question?</h2><p>Search our FAQs to find quick answers.</p></div></div><label><span className="sr-only">Search FAQs</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search FAQs…" /></label></section><section className="profile-panel profile-faq-list"><h2>Getting started</h2>{results.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}{results.length === 0 && <p>No matching questions. Try another search or contact support.</p>}</section><div className="profile-help-banner"><div><strong>Still need help?</strong><p>Our support team is here to help.</p></div><a className="button button-primary" href="/contact">Contact support →</a></div></>
}

export function UserDashboard({ user: initialUser, onLogout, logoutError }) {
  const [user, setUser] = useState(initialUser)
  const requestedTab = new URLSearchParams(window.location.search).get('tab') || 'profile'
  const active = tabs.some(([id]) => id === requestedTab) ? requestedTab : 'profile'
  return <div className="profile-app">
    <aside className="profile-sidebar"><Brand /><nav aria-label="User dashboard navigation"><div className="profile-nav-group"><p>DISCOVER</p><a href="/search"><span>⌕</span>Explore</a><a href="/search"><span>▣</span>Businesses</a><a href="/services"><span>⚒</span>Services</a><a href="/products"><span>▤</span>Products</a></div><SidebarGroup title="MY ACCOUNT" items={accountTabs} active={active} /><SidebarGroup title="ACCOUNT & SETTINGS" items={settingsTabs} active={active} /><SidebarGroup title="HELP & SUPPORT" items={supportTabs} active={active} /><div className="profile-nav-group"><button type="button" onClick={onLogout}><span>⇥</span>Log out</button></div></nav></aside>
    <div className="profile-workspace">
      <header className="profile-topbar"><form action="/search" className="profile-search"><label><span className="sr-only">Search businesses, services and products</span><input name="query" placeholder="Search businesses, services, products…" /></label><button aria-label="Search" type="submit">⌕</button></form><div className="profile-top-actions"><a href="/user-dashboard?tab=favourites" aria-label="Favourites">♡</a><a href="/user-dashboard?tab=messages" aria-label="Messages">☏</a><a href="/user-dashboard?tab=notifications" aria-label="Notifications">♧</a><a className="profile-top-user" href="/user-dashboard" aria-label="View profile"><Avatar name={user.name} /><span><strong>{user.name}</strong><small>View profile</small></span></a><button type="button" onClick={onLogout}>Log out</button></div></header>
      {logoutError && <p className="form-error profile-global-error" role="alert">{logoutError}</p>}
      <main className="profile-content">{active === 'profile' ? <ProfileOverview user={user} onUpdate={setUser} /> : active === 'addresses' ? <AddressTab /> : active === 'settings' ? <SettingsTab user={user} onUpdate={setUser} /> : active === 'help' ? <HelpTab /> : active === 'faqs' ? <FaqTab /> : <UnavailableTab tab={active} />}</main>
      <footer className="profile-footer">© {new Date().getFullYear()} BizConnect India. All rights reserved.</footer>
    </div>
  </div>
}
