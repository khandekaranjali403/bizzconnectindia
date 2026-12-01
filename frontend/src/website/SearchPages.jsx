import { useEffect, useState } from 'react'
import { apiRequest } from '../auth/api.js'
import { categoryDetailUrl, categoryFilterOptions, fetchCategories, filterCategorySelection, readSearchParams, searchCategories, subcategories } from './search.js'
import { productCategoryDetails } from './categoryData.js'
import { SearchBar } from './WebsitePages.jsx'

const types = { Businesses: 'business', Services: 'service', Products: 'product' }

export function DiscoveryPage({ mode }) {
  const search = readSearchParams(window.location.search, mode)
  const [within, setWithin] = useState('')
  const [selection, setSelection] = useState(() => ({ group: search.group, category: search.category, subcategory: search.subcategory }))
  const [state, setState] = useState({ loading: true })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fetchCategories(types[search.type], apiRequest, controller.signal)
      .then((items) => setState({ items }))
      .catch((error) => { if (!controller.signal.aborted) setState({ error: error.message }) })
    return () => controller.abort()
  }, [search.type, attempt])
  const data = state.items || []
  const filtered = searchCategories(searchCategories(filterCategorySelection(data, search), search.query), within)
  const selected = [search.group, search.category, search.subcategory].filter(Boolean)
  const options = categoryFilterOptions(data, selection)
  const clearParams = new URLSearchParams({ type: search.type })
  if (search.query) clearParams.set('query', search.query)
  if (search.location !== 'All locations') clearParams.set('location', search.location)

  return <div className="page-container discovery-page">
    <SearchBar initial={search} />
    <div className="breadcrumbs"><a href="/">Home</a><span>›</span><span>{search.type}</span></div>
    <div className="discovery-heading"><div><p className="eyebrow">BIZZCONNECT DIRECTORY</p><h1>{search.query ? `Results for “${search.query}”` : search.type === 'All' ? 'Explore businesses, services and products' : `Explore ${search.type.toLowerCase()}`}</h1><p>Search {search.type === 'All' ? 'business, service and product' : search.type.toLowerCase()} categories and subcategories from MongoDB. Individual listings and locations are not available.</p>{selected.length > 0 && <p>Selected: {selected.join(' › ')}</p>}{search.location !== 'All locations' && <p>Location “{search.location}” was not applied; location filtering is unavailable for this data.</p>}</div></div>
    <div className="discovery-layout">
      <aside className="filter-panel">
        <div className="filter-heading"><strong>Filters</strong>{selected.length ? <a href={`/search?${clearParams}`}>Clear filters</a> : <button type="button" onClick={() => { setWithin(''); setSelection({ group: '', category: '', subcategory: '' }) }}>Clear filters</button>}</div>
        <label className="filter-search">Search within results<input value={within} onChange={(event) => setWithin(event.target.value)} placeholder="Search..." /></label>
        <form action="/search" className="category-filters">
          <input type="hidden" name="type" value={search.type} />
          <input type="hidden" name="query" value={search.query} />
          {search.location !== 'All locations' && <input type="hidden" name="location" value={search.location} />}
          <label className="filter-search">Department / service type<select name="group" value={selection.group} disabled={state.loading || Boolean(state.error)} onChange={(event) => setSelection({ group: event.target.value, category: '', subcategory: '' })}><option value="">All departments / types</option>{selection.group && !options.groups.includes(selection.group) && <option value={selection.group}>{selection.group} (unavailable)</option>}{options.groups.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <label className="filter-search">Category<select name="category" value={selection.category} disabled={state.loading || Boolean(state.error)} onChange={(event) => setSelection((current) => ({ ...current, category: event.target.value, subcategory: '' }))}><option value="">All categories</option>{selection.category && !options.categories.includes(selection.category) && <option value={selection.category}>{selection.category} (unavailable)</option>}{options.categories.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <label className="filter-search">Subcategory<select name="subcategory" value={selection.subcategory} disabled={state.loading || Boolean(state.error)} onChange={(event) => setSelection((current) => ({ ...current, subcategory: event.target.value }))}><option value="">All subcategories</option>{selection.subcategory && !options.subcategories.includes(selection.subcategory) && <option value={selection.subcategory}>{selection.subcategory} (unavailable)</option>}{options.subcategories.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <button className="button button-primary filter-apply" type="submit" disabled={state.loading || Boolean(state.error)}>Apply filters</button>
        </form>
      </aside>
      <section className="results-area">{state.loading ? <p role="status">Loading categories…</p> : state.error ? <div role="alert"><p>Unable to load categories: {state.error}</p><button className="button button-outline" type="button" onClick={() => { setState({ loading: true }); setAttempt((value) => value + 1) }}>Try again</button></div> : <><div className="results-tabs"><span aria-live="polite">{filtered.length} matching category records</span></div>{filtered.length === 0 ? <p className="empty-state">No matching categories. Try a different search.</p> : <div className="catalog-results">{filtered.map((item) => <article className="content-card" key={item.id}><span className="verified-pill">{item.type}</span><h2>{search.subcategory || item.subcategory}</h2><p>{item.category}</p>{item.group && <p>{item.group}</p>}<a className="button button-outline" href={categoryDetailUrl(item, search.subcategory)}>View details<span className="visually-hidden"> for {search.subcategory || item.subcategory}</span></a></article>)}</div>}</>}</section>
    </div>
  </div>
}

export function ListingDetailPage({ path }) {
  const recordType = path.slice(1)
  const type = recordType === 'product' ? 'Products' : recordType === 'service' ? 'Services' : 'Businesses'
  const params = new URLSearchParams(window.location.search)
  const id = params.get('id')
  const selectedSubcategory = params.get('subcategory')
  const [state, setState] = useState({ loading: Boolean(id) })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    fetchCategories(recordType, apiRequest, controller.signal)
      .then((items) => setState({ item: items.find((item) => item.id === id) }))
      .catch((error) => { if (!controller.signal.aborted) setState({ error: error.message }) })
    return () => controller.abort()
  }, [id, recordType, attempt])
  const item = state.item
  const title = item && selectedSubcategory && subcategories(item).includes(selectedSubcategory) ? selectedSubcategory : item?.subcategory
  const productDetails = item && recordType === 'product' ? productCategoryDetails(item) : null
  const searchUrl = `/search?${new URLSearchParams({ type })}`

  return <div className="page-container detail-page">
    <div className="breadcrumbs"><a href="/">Home</a><span>›</span><a href={searchUrl}>{type}</a><span>›</span><span>Category details</span></div>
    {state.loading ? <p role="status">Loading category details…</p> : state.error ? <div role="alert"><p>Unable to load category details: {state.error}</p><button className="button button-outline" type="button" onClick={() => { setState({ loading: true }); setAttempt((value) => value + 1) }}>Try again</button></div> : !item ? <div role="status"><h1>Category not found</h1><p>Choose a category from the directory to view its details.</p><a className="button button-outline" href={searchUrl}>Browse {type.toLowerCase()}</a></div> : <div className="detail-layout">
      <div className="detail-main"><article className="content-card category-detail">{productDetails && <figure className="product-category-figure"><div className="product-category-art"><img src={productDetails.imageUrl} alt="" /><span aria-hidden="true">{productDetails.icon}</span></div><figcaption>Illustration for this category, not a product photo</figcaption></figure>}<span className="verified-pill">{item.type} category</span><h1>{title}</h1><p>This is a category from the BizConnect directory, not an individual listing.</p>{productDetails && <section className="product-category-description"><h2>About this category</h2><p>{productDetails.description}</p><p>Individual product details and images are not available in the directory yet.</p></section>}<dl><div><dt>Category</dt><dd>{item.category}</dd></div>{item.group && <div><dt>{recordType === 'product' ? 'Department' : 'Service type'}</dt><dd>{item.group}</dd></div>}<div><dt>Subcategories</dt><dd>{subcategories(item).join(', ')}</dd></div></dl><a className="button button-outline" href={searchUrl}>Browse {type.toLowerCase()}</a></article></div>
      <aside className="enquiry-column"><div className="content-card"><h2>Send an enquiry</h2><p>Enquiries are not available yet. This category is not linked to an individual business or listing.</p><form className="enquiry-form" onSubmit={(event) => event.preventDefault()}><label>Name<input name="name" autoComplete="name" placeholder="Your name" /></label><label>Email<input name="email" type="email" autoComplete="email" placeholder="Your email" /></label><label>Phone<input name="phone" type="tel" autoComplete="tel" placeholder="Your phone number" /></label><label>Message<textarea name="message" rows="4" placeholder="Describe your enquiry" /></label><button className="button button-primary" type="submit" disabled>Send enquiry (unavailable)</button></form></div></aside>
    </div>}
  </div>
}
