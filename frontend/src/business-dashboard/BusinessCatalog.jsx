import { useEffect, useState } from 'react'
import { apiRequest } from '../auth/api.js'

function ListingForm({ type, item, onSaved, onCancel }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const product = type === 'product'

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const body = {
      name: form.get('name'),
      category: form.get('category'),
      description: form.get('description'),
      price: Number(form.get('price')),
      status: form.get('status'),
      ...(product ? { stock: Number(form.get('stock')) } : {}),
    }
    setPending(true)
    setError('')
    try {
      const { listing } = await apiRequest(`/api/business/listings/${type}${item ? `/${item.id}` : ''}`, {
        method: item ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      })
      onSaved(listing)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }

  return <form className="business-panel business-listing-form" onSubmit={submit}>
    <h2>{item ? 'Edit' : 'Add'} {type}</h2>
    <div className="business-form-grid">
      <label className="field"><span>Name *</span><input name="name" maxLength={100} defaultValue={item?.name} required /></label>
      <label className="field"><span>Category *</span><input name="category" maxLength={100} defaultValue={item?.category} required /></label>
      <label className="field"><span>Price (₹) *</span><input name="price" type="number" min="0" max="100000000" step="1" defaultValue={item?.price} required /></label>
      {product && <label className="field"><span>Stock *</span><input name="stock" type="number" min="0" max="10000000" step="1" defaultValue={item?.stock} required /></label>}
      <label className="field"><span>Status *</span><select name="status" defaultValue={item?.status || 'active'}><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
      <label className="field business-full-field"><span>Description</span><textarea name="description" rows="3" maxLength={500} defaultValue={item?.description || ''} /></label>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="business-actions"><button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save'}</button><button className="button button-outline" type="button" onClick={onCancel}>Cancel</button></div>
  </form>
}

export function BusinessCatalog({ type }) {
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [busy, setBusy] = useState(false)
  const plural = type === 'product' ? 'Products' : 'Services'

  useEffect(() => {
    const controller = new AbortController()
    apiRequest(`/api/business/listings/${type}`, { signal: controller.signal })
      .then((result) => { setListings(result.listings); setLoading(false) })
      .catch((requestError) => { if (!controller.signal.aborted) { setError(requestError.message); setLoading(false) } })
    return () => controller.abort()
  }, [type])

  function saved(listing) {
    setListings((current) => [listing, ...current.filter((entry) => entry.id !== listing.id)].sort((a, b) => b.id - a.id))
    setEditing(null)
    setError('')
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${item.name}"?`)) return
    setBusy(true)
    setError('')
    try {
      await apiRequest(`/api/business/listings/${type}/${item.id}`, { method: 'DELETE', body: '{}' })
      setListings((current) => current.filter((entry) => entry.id !== item.id))
      if (editing?.id === item.id) setEditing(null)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const filtered = listings.filter((item) => (status === 'all' || item.status === status) && `${item.name} ${item.category}`.toLowerCase().includes(query.toLowerCase()))
  return <>
    <div className="business-page-heading"><div><h1>{plural}</h1><p>Manage your {plural.toLowerCase()} and keep your business information up to date.</p></div><button className="button button-primary" type="button" onClick={() => setEditing({})}>＋ Add new {type}</button></div>
    <div className="business-metrics">
      <Metric icon="▣" label={`Total ${plural}`} value={loading ? '—' : error ? 'Unavailable' : listings.length} />
      <Metric icon="✓" label={`Active ${plural}`} value={loading ? '—' : error ? 'Unavailable' : listings.filter((item) => item.status === 'active').length} tone="blue" />
      <Metric icon="◷" label={`Inactive ${plural}`} value={loading ? '—' : error ? 'Unavailable' : listings.filter((item) => item.status === 'inactive').length} tone="orange" />
      <Metric icon="◉" label="Customer views" value="Unavailable" tone="purple" />
    </div>
    {editing && <ListingForm key={editing.id || 'new'} type={type} item={editing.id ? editing : null} onSaved={saved} onCancel={() => setEditing(null)} />}
    <section className="business-panel">
      <div className="business-filters"><label><span className="business-sr-only">Search {plural.toLowerCase()}</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${plural.toLowerCase()}…`} /></label><label><span className="business-sr-only">Filter by status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label></div>
      <p className="business-note">Listings are saved to your account but are not yet published to the public website.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? <p>Loading {plural.toLowerCase()}…</p> : !error && filtered.length === 0 ? <div className="business-empty"><span>▤</span><h2>{listings.length ? 'No matching listings' : `No ${plural.toLowerCase()} added yet`}</h2><p>{listings.length ? 'Try another search or status.' : `Add your first ${type} to manage it here.`}</p></div> : <div className="business-table-wrap"><table className="business-table"><thead><tr><th>{type}</th><th>Category</th><th>Price</th>{type === 'product' && <th>Stock</th>}<th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><strong>{item.name}</strong><small>{item.description}</small></td><td>{item.category}</td><td>₹{item.price.toLocaleString('en-IN')}</td>{type === 'product' && <td>{item.stock}</td>}<td><span className={`business-status status-${item.status}`}>{item.status}</span></td><td><div className="business-actions"><button type="button" className="business-text-button" disabled={busy} onClick={() => setEditing(item)}>Edit</button><button type="button" className="business-text-button danger" disabled={busy} onClick={() => remove(item)}>Delete</button></div></td></tr>)}</tbody></table></div>}
    </section>
  </>
}

export function Metric({ icon, label, value, tone = 'green' }) {
  return <div className={`business-metric metric-${tone}`}><span>{icon}</span><div><small>{label}</small><strong>{value}</strong></div></div>
}
