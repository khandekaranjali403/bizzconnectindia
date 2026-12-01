import { useEffect, useState } from 'react'
import { apiRequest } from '../auth/api.js'
import { fetchCategories, groupCategories, searchTypes } from './search.js'
import { categoryIcons } from './categoryData.js'

function SectionHeading({ title, link = 'View all', href = '/search' }) {
  return <div className="section-heading"><h2>{title}</h2><a href={href}>{link} <span>→</span></a></div>
}

export function SearchBar({ home = false, initial = { type: 'All', query: '', location: 'All locations' } }) {
  const [active, setActive] = useState(initial.type)
  return (
    <div className={`search-panel${home ? ' search-panel-home' : ''}`}>
      <form className="search-controls" action="/search">
        <label className="search-input"><span>⌕</span><input aria-label="Search categories and subcategories" name="query" defaultValue={initial.query} placeholder="Search categories or subcategories…" /></label>
        <label className="location-select"><span aria-hidden="true">⌖</span><input aria-label="Location worldwide" aria-describedby="location-notice" name="location" defaultValue={initial.location === 'All locations' ? '' : initial.location} placeholder="Any location worldwide" /></label>
        {!home && <label className="category-select"><select aria-label="Search type" name="type" value={active} onChange={(event) => setActive(event.target.value)}>{['All', ...searchTypes].map((type) => <option key={type}>{type}</option>)}</select></label>}
        <button className="button button-primary search-submit" type="submit">⌕ <span>Search</span></button>
      </form>
      <p className="location-notice" id="location-notice">Location filtering is unavailable until location data is added.</p>
    </div>
  )
}

function MetricRow() {
  return <div className="metric-row">{[['♧', '500K+', 'Businesses'], ['⚒', '100K+', 'Services'], ['▣', '5M+', 'Products'], ['⌖', '250+', 'Cities']].map(([icon, total, label]) => <div className="metric" key={label}><span>{icon}</span><p><strong>{total}</strong><small>{label}</small></p></div>)}</div>
}

function categoryLink(type, group, category, subcategory) {
  const params = new URLSearchParams({ type, group })
  if (category) params.set('category', category)
  if (subcategory) params.set('subcategory', subcategory)
  return `/search?${params}`
}

function CategoryBrowser() {
  const [state, setState] = useState({ loading: true })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fetchCategories(undefined, apiRequest, controller.signal)
      .then((items) => setState({ items }))
      .catch((error) => { if (!controller.signal.aborted) setState({ error: error.message }) })
    return () => controller.abort()
  }, [attempt])

  return <section className="page-container section-block category-browser" aria-labelledby="browse-categories">
    <div className="section-heading"><div><p className="eyebrow">EXPLORE THE DIRECTORY</p><h2 id="browse-categories">Browse categories</h2></div><a href="/search">View all <span>→</span></a></div>
    <p>Explore product departments and service types, then choose a category or subcategory.</p>
    {state.loading ? <p role="status">Loading categories…</p> : state.error ? <div role="alert"><p>Unable to load categories: {state.error}</p><button className="button button-outline" type="button" onClick={() => { setState({ loading: true }); setAttempt((value) => value + 1) }}>Try again</button></div> : <div className="category-browser-grid">
      {[['product', 'Products', 'Product departments'], ['service', 'Services', 'Service types']].map(([key, type, title]) => {
        const groups = groupCategories(state.items, key)
        return <div className="category-browser-column" key={key}><h3>{title}</h3>{groups.length === 0 ? <p>No {type.toLowerCase()} categories available.</p> : <div className="category-tiles">{groups.map((group) => <details className="category-group" key={group.name}><summary><span className="category-tile-icon" aria-hidden="true">{categoryIcons[group.name] || (key === 'product' ? '📦' : '🛠️')}</span><strong>{group.name}</strong><small>{group.categories.length} {group.categories.length === 1 ? 'category' : 'categories'}</small><span className="category-tile-action">Explore <span className="category-tile-toggle" aria-hidden="true">⌄</span></span></summary><div className="category-tile-content"><a className="category-group-link" href={categoryLink(type, group.name)}>View all in {group.name} →</a><div className="category-list">{group.categories.map((category) => <details className="category-item" key={category.name}><summary>{category.name}</summary><a href={categoryLink(type, group.name, category.name)}>View all in {category.name} →</a><ul>{category.subcategories.map((subcategory) => <li key={subcategory}><a href={categoryLink(type, group.name, category.name, subcategory)}>{subcategory}</a></li>)}</ul></details>)}</div></div></details>)}</div>}</div>
      })}
    </div>}
  </section>
}

export function HomePage() {
  return (
    <div className="home-page">
      <section className="home-hero page-container">
        <div className="hero-copy">
          <p className="eyebrow">YOUR LOCAL DISCOVERY PLATFORM</p>
          <h1>Discover business,<br />service &<br /><span>product categories</span></h1>
          <p>Explore business, service and product categories in the BizConnect directory.</p>
        </div>
        <div className="hero-art" aria-label="Illustration of a customer discovering local businesses">
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
          <div className="hero-person"><span>👩🏻</span><b>LOCAL<br />DISCOVERY</b></div>
          <span className="hero-spark spark-one">✦</span><span className="hero-spark spark-two">✧</span>
        </div>
        <SearchBar home />
      </section>

      <CategoryBrowser />

      <section className="business-cta page-container">
        <div className="cta-illustration"><span>👨🏽‍💼</span></div>
        <div className="cta-copy"><p className="eyebrow">FOR LOCAL BUSINESSES</p><h2>Grow your business with BizConnect</h2><p>Create a business account to manage your business details.</p><a className="button button-primary" href="/register-business">Register your business</a></div>
      </section>
    </div>
  )
}

export function AboutPage() {
  return <div className="page-container info-page"><section className="about-hero"><div><p className="eyebrow">ABOUT BIZCONNECT INDIA</p><h1>Connecting India.<br />Empowering businesses.<br /><span>Enriching lives.</span></h1><p>We connect people with trusted businesses, professional services and quality products in their neighbourhood.</p><div className="hero-proof"><span>✓ Trusted</span><span>✓ Smart</span><span>✓ Growing</span></div></div><div className="about-art"><span>🇮🇳</span><div className="about-bubble bubble-a">500K+<small>Businesses</small></div><div className="about-bubble bubble-b">100K+<small>Services</small></div></div></section><MetricRow /><section className="story-grid"><div className="story-art">📍<span>Made in India</span></div><div><p className="eyebrow">OUR STORY</p><h2>Built in India, for India</h2><p>BizConnect India was founded with a simple goal—to bridge the gap between local businesses and customers. Whether it’s a small shop in your neighbourhood or a growing enterprise, every business deserves to be discovered.</p><div className="value-list"><span>⌕ <b>Discover</b> Find businesses, services and products near you.</span><span>➤ <b>Connect</b> Contact, enquire and connect in one click.</span><span>↗ <b>Grow</b> Help businesses grow with visibility and trust.</span></div></div></section><div className="mission-grid"><article><span>◎</span><div><h3>Our mission</h3><p>To empower businesses with visibility, credibility and growth opportunities while helping customers find the best around them.</p></div></article><article><span>◉</span><div><h3>Our vision</h3><p>To become India’s most trusted platform for local businesses, services and products.</p></div></article></div><section className="section-block"><SectionHeading title="Why choose BizConnect?" link="" /><div className="feature-grid">{benefitCards.map(([icon, title, copy]) => <article className="feature-card" key={title}><span>{icon}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></section><section className="business-cta"><div className="cta-illustration">🤝</div><div className="cta-copy"><h2>Are you a business owner?</h2><p>Join BizConnect India and grow your business with thousands of potential customers.</p><a className="button button-primary" href="/register-business">Register your business →</a></div></section></div>
}

const benefitCards = [
  ['◈', 'Verified businesses', 'Find trusted local businesses you can rely on.'],
  ['⌕', 'Smart search & filters', 'Find exactly what you need, faster.'],
  ['☏', 'Direct communication', 'Enquire, chat or call businesses instantly.'],
  ['☆', 'Reviews & ratings', 'Real reviews from real customers.'],
  ['♢', 'Best offers & deals', 'Exclusive offers from businesses near you.'],
  ['↗', 'Grow your business', 'Powerful tools to be discovered and grow.'],
]

export function ContactPage() {

  return <div className="page-container info-page"><section className="contact-hero"><div><p className="eyebrow">CONTACT US</p><h1>We’re here to help<br />you <span>connect better.</span></h1><p>Have questions, suggestions, or need support? Our team is ready to assist you.</p><div className="hero-proof"><span>◉ Quick support · Reply within 24 hours</span><span>◈ Trusted & secure</span></div></div><div className="contact-hero-art">☎</div></section><section className="contact-card"><div className="contact-details"><h2>Get in touch</h2><p>Choose the best way to reach us. We’re here to help with everything you need.</p><ContactDetail icon="⌖" title="Our office" lines={['BizConnect India Pvt. Ltd.', 'Pune, Maharashtra, India']} /><ContactDetail icon="☎" title="Phone" lines={['+91 12345 67890', 'Mon–Sat: 9:00 AM – 7:00 PM']} /><ContactDetail icon="✉" title="Email" lines={['hello@bizconnectindia.com', 'support@bizconnectindia.com']} /><ContactDetail icon="☏" title="WhatsApp" lines={['+91 12345 67890', 'Chat with us on WhatsApp']} /></div><div className="contact-form-wrap"><h2>Send us a message</h2><p>Fill out the form and our team will get back to you shortly.</p><form className="contact-form" onSubmit={(event) => event.preventDefault()}><label>Your name<input placeholder="Enter your full name" required /></label><label>Email address<input type="email" placeholder="Enter your email address" required /></label><label>Phone number<input type="tel" placeholder="Enter your phone number" /></label><label>Subject<select defaultValue=""><option value="" disabled>Select a subject</option><option>Customer support</option><option>Business partnership</option><option>Feedback</option></select></label><label className="full-field">Message<textarea placeholder="Tell us more about your query..." rows="4" required /></label><p className="full-field">Message delivery is not available yet.</p><button className="button button-primary full-field" type="submit" disabled>Send message</button></form></div></section><div className="contact-bottom"><div className="map-panel contact-map"><div className="map-label">BizConnect India Office <span>⌖</span></div><span className="map-pin pin-a">⌖</span><span className="map-roads">Pune · Maharashtra</span></div><div className="content-card"><h2>Other ways to connect</h2><p>Customer support · Business partnership · Feedback</p><a className="button button-outline" href="/faqs">Visit FAQs →</a></div></div></div>
}

function ContactDetail({ icon, title, lines }) {
  return <div className="contact-detail"><span>{icon}</span><div><strong>{title}</strong>{lines.map((line) => <small key={line}>{line}</small>)}</div></div>
}

export function FaqPage() {
  const [category, setCategory] = useState('All questions')
  const [search, setSearch] = useState('')
  const categoriesList = ['All questions', 'General', 'For customers', 'For businesses', 'Payments', 'Account']
  const questions = [
    ['General', 'What is BizConnect India?', 'BizConnect India is a growing platform that connects businesses and customers across India. Discover local businesses, services, products, offers and connect with verified sellers easily.'],
    ['General', 'How can I find businesses on BizConnect India?', 'Use search to explore businesses, services and products. Filter by location, category, ratings and what matters to you.'],
    ['For customers', 'Is BizConnect India free to use?', 'Discovering and contacting businesses is free. Some premium features may have separate charges.'],
    ['For businesses', 'How can I list my business on BizConnect India?', 'Select Register your business, complete the business details and our team will help you get started.'],
    ['For businesses', 'What information is required to register my business?', 'You will need your business name, category, address and contact person details. Additional verification information may be requested.'],
    ['For customers', 'How do customers contact businesses?', 'Use the call, WhatsApp or enquiry options on a business profile to connect directly.'],
    ['Account', 'Is my personal information safe with BizConnect India?', 'We use appropriate safeguards and only use your information to provide and improve our services.'],
    ['Payments', 'What payment methods are accepted?', 'Available payment methods are shown during checkout for the relevant service or subscription.'],
    ['For businesses', 'How do I update my business information?', 'Log in to your business account and update your profile. Contact support if you need help.'],
    ['Account', 'How can I delete my account?', 'Contact our support team and we will guide you through your account deletion request.'],
  ]
  const visible = questions.filter(([group, question, answer]) => (category === 'All questions' || group.toLowerCase() === category.toLowerCase()) && `${question} ${answer}`.toLowerCase().includes(search.toLowerCase()))
  return <div className="page-container faq-page"><div className="breadcrumbs"><a href="/">Home</a><span>›</span><span>FAQs</span></div><section className="faq-hero"><div><p className="eyebrow">HELP & SUPPORT</p><h1>Frequently asked questions</h1><p>Find answers to common questions about BizConnect India.</p><label className="faq-search">⌕<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search for questions..." /></label></div><div className="faq-art"><span>FAQ</span><i>•••</i></div></section><div className="faq-categories">{categoriesList.map((item) => <button type="button" key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div><div className="faq-list">{visible.map(([, question, answer], index) => <details className="faq-item" key={question} open={index === 0}><summary><span className="faq-number">{index + 1}</span><strong>{question}</strong><i>⌄</i></summary><p>{answer}</p></details>)}{visible.length === 0 && <p className="empty-state">No matching questions. Try another search or <a href="/contact">contact support</a>.</p>}<section className="faq-support"><span>☏</span><div><h2>Still have questions?</h2><p>Our support team is here to help.</p></div><a className="button button-primary" href="/contact">Contact support →</a></section></div></div>
}

const legalContent = {
  '/privacy': { title: 'Privacy policy', intro: 'Your privacy is important to us. This policy explains how BizConnect India collects, uses and protects your information.', sections: [['Information we collect', 'We may collect personal information you provide, account details, usage information and location information when you use our services.'], ['How we use your information', 'We use information to provide and improve the platform, communicate with you, personalize your experience and protect against fraud.'], ['How we share information', 'We do not sell your personal information. We share information only with service providers, relevant businesses when you make an enquiry, or when required by law.'], ['Data security', 'We use appropriate technical and organizational measures to protect your information.'], ['Cookies', 'We use cookies and similar technologies to improve your experience. You can manage cookies through your browser settings.'], ['Your choices', 'You may access, update or delete your personal information by contacting us.'], ['Contact us', 'For privacy questions, email support@bizconnectindia.com.']] },
  '/terms': { title: 'Terms & conditions', intro: 'Please read these terms carefully before using BizConnect India. By accessing the platform, you agree to these terms.', sections: [['Acceptance of terms', 'By accessing the platform, you agree to these Terms and Conditions and our Privacy Policy.'], ['Use of the platform', 'You agree to use the platform only for lawful purposes and in compliance with applicable laws.'], ['Business listings and information', 'Businesses are responsible for ensuring that information provided on the platform is accurate and current.'], ['Payments and subscriptions', 'Some platform features may require payment. Fees are non-refundable unless stated otherwise.'], ['Prohibited activities', 'You agree not to disrupt the platform, attempt unauthorized access or violate applicable law.'], ['Third-party links', 'Our platform may contain links to third-party services. We are not responsible for their content or practices.'], ['Contact us', 'For questions about these terms, contact support@bizconnectindia.com.']] },
  '/refund': { title: 'Refund policy', intro: 'We strive to provide the best experience for users and customers. Please review how refunds are handled.', sections: [['Eligibility for refund', 'Refunds may apply to duplicate payments, technical failures or services not delivered as promised.'], ['Non-refundable services', 'Partial usage, expired subscriptions and third-party charges are non-refundable unless required by law.'], ['Refund request window', 'Please raise refund requests within 7 days of the payment date.'], ['How to request a refund', 'Contact support with your order details and reason. Our team will respond within 2–3 business days.'], ['Refund process', 'Approved refunds are returned to the original payment method within 5–7 business days.'], ['Need help?', 'Email support@bizconnectindia.com for assistance.']] },
}

export function LegalPage({ path }) {
  const { title, intro, sections } = legalContent[path]
  return <div className="page-container legal-page"><div className="breadcrumbs"><a href="/">Home</a><span>›</span><span>{title}</span></div><section className="legal-hero"><div><p className="eyebrow">BIZCONNECT INDIA</p><h1>{title}</h1><p>{intro}</p><small>▦ Last updated: 24 May 2025</small></div><span className="legal-art">{path === '/privacy' ? '◈' : path === '/terms' ? '☷' : '₹'}</span></section><article className="legal-content"><p>{intro}</p>{sections.map(([heading, copy], index) => <section key={heading}><span className="legal-number">{String(index + 1).padStart(2, '0')}</span><div><h2>{heading}</h2><p>{copy}</p></div></section>)}</article></div>
}
