import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { openDatabase } from '../models/database.js'
import { createApp } from '../auth/app.js'

test('business profiles and listings persist and are isolated by account and role', async (t) => {
  const db = openDatabase(':memory:')
  const server = createApp(db).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); db.close() })
  const base = `http://127.0.0.1:${server.address().port}`

  async function request(path, { method = 'GET', body, cookie } = {}) {
    const headers = {}
    if (method !== 'GET') {
      headers['Content-Type'] = 'application/json'
      headers.Origin = base
    }
    if (cookie) headers.Cookie = cookie
    const response = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
    return { status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] }
  }

  async function createAndLogin(email, role) {
    const body = { name: email, email, password: 'password123', role, ...(role === 'business' ? { businessName: 'Example Shop' } : {}) }
    assert.equal((await request('/api/auth/register', { method: 'POST', body })).status, 201)
    return (await request('/api/auth/login', { method: 'POST', body })).cookie
  }

  const owner = await createAndLogin('owner@example.test', 'business')
  const other = await createAndLogin('other@example.test', 'business')
  const user = await createAndLogin('user@example.test', 'user')
  assert.equal((await request('/api/business/profile')).status, 401)
  assert.equal((await request('/api/business/profile', { cookie: user })).status, 403)
  const profile = { name: 'Owner', businessName: 'New Shop', category: 'Retail', phone: '1234567890', website: 'https://example.test', description: 'Local shop' }
  assert.equal((await request('/api/business/profile', { method: 'PUT', body: { ...profile, website: 'javascript:alert(1)' }, cookie: owner })).status, 400)
  assert.equal((await request('/api/business/profile', { method: 'PUT', body: profile, cookie: owner })).data.profile.businessName, 'New Shop')
  assert.equal((await request('/api/business/profile', { cookie: owner })).data.profile.description, 'Local shop')
  assert.equal((await request('/api/business/profile', { cookie: other })).data.profile.businessName, 'Example Shop')
  assert.equal((await request('/api/dashboards/business', { cookie: owner })).data.user.name, 'Owner')

  const listing = { name: 'Widget', category: 'Electronics', description: 'A widget', price: 250, stock: 5, status: 'active' }
  assert.equal((await request('/api/business/listings/product', { method: 'POST', body: { ...listing, price: -1 }, cookie: owner })).status, 400)
  assert.equal((await request('/api/business/listings/product', { method: 'POST', body: { ...listing, stock: 1.5 }, cookie: owner })).status, 400)
  assert.equal((await request('/api/business/listings/product', { method: 'POST', body: listing, cookie: user })).status, 403)
  const created = await request('/api/business/listings/product', { method: 'POST', body: listing, cookie: owner })
  assert.equal(created.status, 201)
  assert.equal((await request('/api/business/listings/service', { cookie: owner })).data.listings.length, 0)
  assert.equal((await request('/api/business/listings/product', { cookie: owner })).data.listings[0].name, 'Widget')
  assert.equal((await request('/api/business/listings/product', { cookie: other })).data.listings.length, 0)
  const path = `/api/business/listings/product/${created.data.listing.id}`
  assert.equal((await request(path, { method: 'PUT', body: listing, cookie: other })).status, 404)
  assert.equal((await request(path, { method: 'DELETE', body: {}, cookie: other })).status, 404)
  assert.equal((await request(path, { method: 'PUT', body: { ...listing, name: 'Updated', status: 'inactive' }, cookie: owner })).data.listing.name, 'Updated')
  assert.equal((await request(`/api/business/listings/service/${created.data.listing.id}`, { method: 'DELETE', body: {}, cookie: owner })).status, 404)
  assert.equal((await request(path, { method: 'DELETE', body: {}, cookie: owner })).status, 200)
  assert.deepEqual((await request('/api/business/listings/product', { cookie: owner })).data.listings, [])
  const service = await request('/api/business/listings/service', { method: 'POST', body: listing, cookie: owner })
  assert.equal(service.status, 201)
  assert.equal(service.data.listing.stock, null)
  assert.equal((await request('/api/business/listings/other', { cookie: owner })).status, 404)
})
