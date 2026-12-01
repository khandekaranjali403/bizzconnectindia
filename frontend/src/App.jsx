import './App.css'
import { SiteFooter, SiteHeader } from './components/SiteShell.jsx'
import { AuthPage } from './auth/AuthPages.jsx'
import { ProtectedDashboard } from './components/ProtectedDashboard.jsx'
import {
  AboutPage,
  ContactPage,
  FaqPage,
  HomePage,
  LegalPage,
} from './website/WebsitePages.jsx'
import { DiscoveryPage, ListingDetailPage } from './website/SearchPages.jsx'

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'

  if (
    ['/login', '/register', '/register-user', '/register-business', '/forgot-password'].includes(
      path,
    )
  ) {
    return <AuthPage path={path} />
  }

  const dashboardRoles = {
    '/user-dashboard': 'user',
    '/business-dashboard': 'business',
    '/admin-dashboard': 'admin',
  }
  if (Object.hasOwn(dashboardRoles, path)) {
    return <ProtectedDashboard role={dashboardRoles[path]} />
  }

  let page
  if (path === '/') page = <HomePage />
  else if (path === '/search') page = <DiscoveryPage mode="All" />
  else if (path === '/services') page = <DiscoveryPage mode="Services" />
  else if (path === '/products') page = <DiscoveryPage mode="Products" />
  else if (path === '/about') page = <AboutPage />
  else if (path === '/contact') page = <ContactPage />
  else if (path === '/business' || path === '/service' || path === '/product') {
    page = <ListingDetailPage path={path} />
  } else if (path === '/faqs') page = <FaqPage />
  else if (
    ['/privacy', '/terms', '/refund'].includes(path)
  ) {
    page = <LegalPage path={path} />
  } else page = <HomePage />

  return (
    <>
      <SiteHeader hideCategories={path === '/'} />
      <main>{page}</main>
      <SiteFooter />
    </>
  )
}

export default App
