const navigation = [
  ['Home', '/'],
  ['Categories', '/products'],
  ['Cities', '/search'],
  ['Offers', '/products'],
  ['For Business', '/register-business'],
  ['Pricing', '/register-business'],
  ['About Us', '/about'],
  ['Contact Us', '/contact'],
]

export function Brand({ inverse = false }) {
  return (
    <a className={`brand${inverse ? ' brand-inverse' : ''}`} href="/" aria-label="BizConnect India home">
      <span className="brand-mark" aria-hidden="true">⌖</span>
      <span className="brand-name">BizConnect<span>INDIA</span></span>
    </a>
  )
}

export function SiteHeader({ hideCategories = false }) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.filter(([label]) => !hideCategories || label !== 'Categories').map(([label, href]) => (
            <a href={href} key={label}>{label}</a>
          ))}
        </nav>
        <div className="header-actions">
          <a className="button button-outline app-button" href="/contact">♧ <span>Download App</span></a>
          <a className="login-link" href="/login">Login</a>
          <a className="button button-primary register-button" href="/register">Register</a>
        </div>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-about">
          <Brand inverse />
          <p>India’s growing platform to discover businesses, services and products in your locality.</p>
          <div className="social-links" aria-label="Social links">
            <a href="/about" aria-label="Facebook">f</a>
            <a href="/about" aria-label="Instagram">◎</a>
            <a href="/about" aria-label="LinkedIn">in</a>
            <a href="/about" aria-label="YouTube">▶</a>
          </div>
        </div>
        <FooterColumn title="Discover" links={ [['Businesses', '/search'], ['Services', '/services'], ['Products', '/products'], ['Categories', '/products'], ['Cities', '/search'], ['Offers', '/products']] } />
        <FooterColumn title="For Customers" links={ [['How It Works', '/about'], ['FAQs', '/faqs'], ['Contact Us', '/contact']] } />
        <FooterColumn title="For Business" links={ [['Register Business', '/register-business'], ['Pricing', '/register-business'], ['Business Login', '/login?role=business']] } />
        <FooterColumn title="Company" links={ [['About Us', '/about'], ['Privacy Policy', '/privacy'], ['Terms & Conditions', '/terms'], ['Refund Policy', '/refund']] } />
        <div className="footer-apps">
          <strong>Download Our App</strong>
          <a href="/contact">▶ Google Play</a>
          <a href="/contact"> App Store</a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 BizConnect India. All rights reserved.</span>
        <span>Made with <b>♥</b> in India</span>
      </div>
    </footer>
  )
}

function FooterColumn({ title, links }) {
  return (
    <div className="footer-column">
      <strong>{title}</strong>
      {links.map(([label, href]) => <a href={href} key={label}>{label}</a>)}
    </div>
  )
}
