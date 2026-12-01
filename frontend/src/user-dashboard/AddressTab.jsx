import { useEffect, useState } from 'react'
import { apiRequest } from '../auth/api.js'

function AddressForm({ address, onCancel, onSaved }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const body = Object.fromEntries(form.entries())
    body.isDefault = form.has('isDefault')
    setError('')
    setPending(true)
    try {
      const result = await apiRequest(address?.id ? `/api/user/addresses/${address.id}` : '/api/user/addresses', {
        method: address?.id ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      })
      onSaved(result.address)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }

  return <form className="profile-panel address-form" onSubmit={submit}>
    <h2>{address ? 'Edit address' : 'Add an address'}</h2>
    <div className="address-form-grid">
      <label className="field"><span>Label</span><input name="label" placeholder="Home, work or another label" maxLength={50} defaultValue={address?.label} required /></label>
      <label className="field"><span>Address</span><input name="address" placeholder="Street address" maxLength={250} defaultValue={address?.address} required /></label>
      <label className="field"><span>City</span><input name="city" maxLength={100} defaultValue={address?.city} required /></label>
      <label className="field"><span>State</span><input name="state" maxLength={100} defaultValue={address?.state} required /></label>
      <label className="field"><span>PIN code</span><input name="pincode" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} defaultValue={address?.pincode} required /></label>
    </div>
    <label className="check-label"><input type="checkbox" name="isDefault" defaultChecked={Boolean(address?.isDefault)} /> Set as default address</label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="profile-actions"><button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save address'}</button><button className="button button-outline" type="button" onClick={onCancel}>Cancel</button></div>
  </form>
}

export function AddressTab() {
  const [addresses, setAddresses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    apiRequest('/api/user/addresses', { signal: controller.signal })
      .then((result) => { setAddresses(result.addresses); setLoading(false) })
      .catch((requestError) => { if (!controller.signal.aborted) { setError(requestError.message); setLoading(false) } })
    return () => controller.abort()
  }, [])

  function saved(address) {
    setAddresses((current) => [
      ...current.filter((item) => item.id !== address.id).map((item) => address.isDefault ? { ...item, isDefault: 0 } : item),
      address,
    ].sort((a, b) => b.isDefault - a.isDefault || b.id - a.id))
    setError('')
    setEditing(null)
  }

  async function remove(address) {
    if (!window.confirm(`Delete "${address.label}" address?`)) return
    setBusy(true)
    setError('')
    try {
      await apiRequest(`/api/user/addresses/${address.id}`, { method: 'DELETE', body: '{}' })
      setAddresses((current) => current.filter((item) => item.id !== address.id))
      if (editing?.id === address.id) setEditing(null)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return <><div className="profile-page-heading"><div><h1>My Addresses</h1><p>Manage your saved addresses for future enquiries and bookings.</p></div><button className="button button-primary" type="button" onClick={() => setEditing({})}>＋ Add new address</button></div>
    {editing && <AddressForm key={editing.id || 'new'} address={editing.id ? editing : null} onCancel={() => setEditing(null)} onSaved={saved} />}
    {error && <p className="form-error" role="alert">{error}</p>}
    {loading ? <p>Loading addresses…</p> : !error && addresses.length === 0 ? <div className="profile-empty"><span className="profile-icon">⌖</span><h2>No saved addresses yet</h2><p>Add an address to keep it handy for later.</p><button className="button button-outline" type="button" onClick={() => setEditing({})}>Add address</button></div> : <div className="address-list">{addresses.map((address) => <article className="profile-panel address-card" key={address.id}><span className="profile-icon">⌂</span><div className="address-copy"><h2>{address.label} {Boolean(address.isDefault) && <span className="address-default">Default</span>}</h2><p>{address.address}<br />{address.city}, {address.state} - {address.pincode}</p></div><div className="profile-actions"><button className="button button-outline" type="button" disabled={busy} onClick={() => setEditing(address)}>Edit</button><button className="button button-outline" type="button" disabled={busy} onClick={() => remove(address)}>Delete</button></div></article>)}</div>}
  </>
}
