import { useState } from 'react'
import { Brand } from '../components/SiteShell.jsx'
import { apiRequest, dashboardPath } from './api.js'

const benefits = [
  ['✓', 'Verified businesses', 'Find trusted local businesses'],
  ['⌕', 'Smart search & filters', 'Find exactly what you need'],
  ['☆', 'Best offers & deals', 'Discover local discounts'],
  ['☏', 'Easy communication', 'Connect and enquire instantly'],
  ['♡', 'Reviews & ratings', 'Choose with confidence'],
  ['◈', 'Safe & secure', 'Your privacy is our priority'],
]

function AuthLayout({ children, business = false }) {
  return (
    <div className="auth-page">
      <section className="auth-story">
        <Brand />
        <div className="auth-copy">
          <p className="eyebrow">BIZCONNECT INDIA</p>
          <h1>{business ? <>Grow your business.<br />Reach more customers.</> : <>Connect. Discover.<br /><span>Grow Together.</span></>}</h1>
          <p>{business ? 'Showcase your business to customers searching for trusted products and services.' : 'Your trusted platform to discover businesses, services and products across India.'}</p>
        </div>
        <div className="auth-illustration" aria-hidden="true">
          <span className="city-dot dot-one">⌖</span><span className="city-dot dot-two">⌖</span><span className="city-dot dot-three">⌖</span>
          <div className="shop-illustration"><div className="shop-sign">LOCAL BUSINESS</div><div className="shop-awning"><i /><i /><i /><i /><i /></div><div className="shop-front"><span>▣</span><span>▣</span><b>OPEN</b></div></div>
          <div className="floating-stat"><strong>500K+</strong><span>Local businesses</span></div>
        </div>
        <div className="benefit-grid">{benefits.map(([icon, title, detail]) => <div className="benefit-item" key={title}><span>{icon}</span><strong>{title}</strong><small>{detail}</small></div>)}</div>
      </section>
      <section className="auth-content">{children}</section>
    </div>
  )
}

function Field({ label, name, type = 'text', placeholder, autoComplete, minLength, maxLength }) {
  return (
    <label className="field">
      <span>{label} <b>*</b></span>
      <input name={name} type={type} placeholder={placeholder} autoComplete={autoComplete} minLength={minLength} maxLength={maxLength} required />
    </label>
  )
}

function LoginForm() {
  const requestedRole = new URLSearchParams(window.location.search).get('role')
  const [role, setRole] = useState(['user', 'business', 'admin'].includes(requestedRole) ? requestedRole : 'user')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    const form = new FormData(event.currentTarget)
    try {
      const { user } = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: form.get('email'), password: form.get('password'), role }),
      })
      window.location.assign(dashboardPath(user.role))
    } catch (requestError) {
      setError(requestError.message)
      setPending(false)
    }
  }

  return <div className="auth-card">
    <div className="auth-card-heading"><p className="eyebrow">WELCOME BACK</p><h2>Sign in to BizConnect</h2><p>Select your account type and sign in.</p></div>
    <div className="account-tabs" role="group" aria-label="Account type">
      {['user', 'business', 'admin'].map((type) => <button key={type} type="button" className={role === type ? 'active' : ''} aria-pressed={role === type} onClick={() => setRole(type)}>{type === 'user' ? 'User' : type === 'business' ? 'Business' : 'Admin'}</button>)}
    </div>
    <form className="auth-form" onSubmit={handleSubmit}>
      <Field label="Email address" name="email" type="email" placeholder="Enter your email address" autoComplete="email" maxLength={254} />
      <Field label="Password" name="password" type="password" placeholder="Enter your password" autoComplete="current-password" maxLength={128} />
      <a className="auth-help-link" href="/forgot-password">Forgot password?</a>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-primary auth-submit" type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Login'} <span>→</span></button>
    </form>
    {role === 'admin' ? <p className="auth-switch">Admin accounts are created by an existing administrator or privately in the server terminal.</p> : <p className="auth-switch">New to BizConnect? <a href={role === 'business' ? '/register-business' : '/register-user'}>Create an account</a></p>}
    <p className="auth-legal">By continuing, you agree to our <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.</p>
  </div>
}

function RegistrationChoice() {
  return <div className="auth-card">
    <p className="eyebrow">GET STARTED</p><h2>Join BizConnect</h2>
    <p className="auth-intro">Choose the account that is right for you.</p>
    <div className="role-choices">
      <a href="/register-user"><span>♙</span><div><strong>User account</strong><small>Discover businesses, services and products.</small></div><b>→</b></a>
      <a href="/register-business"><span>▣</span><div><strong>Business account</strong><small>Connect with customers and grow your business.</small></div><b>→</b></a>
    </div>
    <p className="auth-switch">Already have an account? <a href="/login">Log in</a></p>
    <p className="auth-switch">Admin? <a href="/login?role=admin">Admin login</a></p>
  </div>
}

function RegistrationForm({ role }) {
  const business = role === 'business'
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [created, setCreated] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    if (form.get('password') !== form.get('confirmPassword')) {
      setError('Passwords do not match.')
      return
    }
    setPending(true)
    try {
      await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: form.get('name'), email: form.get('email'), password: form.get('password'), businessName: form.get('businessName'), role }),
      })
      setCreated(true)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }

  if (created) return <div className="auth-card"><p className="eyebrow">ACCOUNT CREATED</p><h2>Welcome to BizConnect</h2><p>Your {business ? 'business' : 'user'} account is ready. Sign in to continue.</p><a className="button button-primary" href={`/login?role=${role}`}>Go to login →</a></div>

  return <div className="auth-card">
    <p className="eyebrow">{business ? 'GROW WITH US' : 'GET STARTED'}</p>
    <h2>{business ? 'Register your business' : 'Create your account'}</h2>
    <p className="auth-intro">{business ? 'Reach nearby customers and grow your brand.' : 'Join the community and find great local businesses.'}</p>
    <form className="auth-form" onSubmit={handleSubmit}>
      {business && <Field label="Business name" name="businessName" placeholder="Enter your business name" maxLength={100} />}
      <Field label="Full name" name="name" placeholder="Enter your full name" autoComplete="name" maxLength={100} />
      <Field label="Email address" name="email" type="email" placeholder="Enter your email address" autoComplete="email" maxLength={254} />
      <Field label="Password" name="password" type="password" placeholder="At least 8 characters" autoComplete="new-password" minLength={8} maxLength={128} />
      <Field label="Confirm password" name="confirmPassword" type="password" placeholder="Confirm your password" autoComplete="new-password" minLength={8} maxLength={128} />
      <label className="check-label"><input type="checkbox" required /> I agree to the <a href="/terms">Terms of Service</a> and <a href="/privacy">Privacy Policy</a></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-primary auth-submit" type="submit" disabled={pending}>{pending ? 'Creating account…' : 'Create account'} <span>→</span></button>
    </form>
    <p className="auth-switch">Already have an account? <a href={`/login?role=${role}`}>Log in</a></p>
    <p className="auth-switch"><a href="/register">Choose another account type</a></p>
  </div>
}

function ForgotPassword() {
  return <AuthLayout><div className="auth-card"><h2>Password recovery</h2><p>Password reset is not available yet. Contact your administrator or support for assistance.</p><a className="button button-outline" href="/login">Back to login</a> <a className="button button-outline" href="/contact">Contact support</a></div></AuthLayout>
}

export function AuthPage({ path }) {
  if (path === '/forgot-password') return <ForgotPassword />
  const business = path === '/register-business'
  return <AuthLayout business={business}>
    {path === '/login' ? <LoginForm /> : path === '/register' ? <RegistrationChoice /> : <RegistrationForm role={business ? 'business' : 'user'} />}
  </AuthLayout>
}
