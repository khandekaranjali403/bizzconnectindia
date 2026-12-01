import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { openDatabase } from '../models/database.js'
import { createApp } from './app.js'
import { hashPassword } from './password.js'

test('registration, authentication, role permissions, and logout', async (t) => {
  const db = openDatabase(':memory:')
  const server = createApp(db).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); db.close() })
  const base = `http://127.0.0.1:${server.address().port}`

  async function request(path, { method = 'GET', body, cookie, origin = base } = {}) {
    const headers = {}
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) {
      headers['Content-Type'] = 'application/json'
      if (origin) headers.Origin = origin
    }
    if (cookie) headers.Cookie = cookie
    const response = await fetch(`${base}${path}`, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    })
    return { status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0], rawCookie: response.headers.get('set-cookie') }
  }

  const registration = (role, email) => ({ role, email, password: 'password123', name: `${role} name`, ...(role === 'business' ? { businessName: 'Example shop' } : {}) })
  assert.equal((await request('/api/auth/register', { method: 'POST', body: registration('admin', 'admin@example.test') })).status, 400)
  assert.equal((await request('/api/auth/register', { method: 'POST', body: registration('user', 'user@example.test'), origin: 'https://other.example' })).status, 403)
  assert.equal((await request('/api/auth/register', { method: 'POST', body: registration('user', 'user@example.test'), origin: '' })).status, 403)
  assert.equal((await request('/api/auth/register', { method: 'POST', body: registration('user', 'user@example.test') })).status, 201)
  assert.equal((await request('/api/auth/register', { method: 'POST', body: registration('user', 'USER@example.test') })).status, 409)
  assert.equal((await request('/api/auth/register', { method: 'POST', body: registration('business', 'business@example.test') })).status, 201)
  db.prepare('INSERT INTO users (name, email, role, password_hash) VALUES (?, ?, ?, ?)').run('Admin', 'admin@example.test', 'admin', await hashPassword('password123'))
  assert.equal((await request('/api/auth/login', { method: 'POST', body: { email: 'user@example.test', password: 'wrong', role: 'user' } })).status, 401)
  assert.equal((await request('/api/auth/login', { method: 'POST', body: { email: 'user@example.test', password: 'password123', role: 'admin' } })).status, 401)

  const cookies = {}
  for (const role of ['user', 'business', 'admin']) {
    const login = await request('/api/auth/login', { method: 'POST', body: { email: `${role}@example.test`, password: 'password123', role } })
    assert.equal(login.status, 200)
    assert.equal(login.data.user.role, role)
    assert.match(login.rawCookie, /HttpOnly; SameSite=Strict/)
    cookies[role] = login.cookie
    for (const dashboard of ['user', 'business', 'admin']) {
      const response = await request(`/api/dashboards/${dashboard}`, { cookie: login.cookie })
      assert.equal(response.status, role === dashboard ? 200 : 403, `${role} accessing ${dashboard}`)
      if (role === 'admin' && dashboard === 'admin') assert.equal(response.data.accounts.length, 3)
      if (role === 'business' && dashboard === 'business') assert.equal(response.data.user.businessName, 'Example shop')
    }
  }

  assert.equal((await request('/api/dashboards/admin')).status, 401)
  // Only an admin receives cross-account listing and business data.
  const businessId = db.prepare("SELECT id FROM users WHERE role = 'business'").get().id
  db.prepare('INSERT INTO business_profiles (user_id, category) VALUES (?, ?)').run(businessId, 'Repairs')
  db.prepare("INSERT INTO business_listings (user_id, type, name, category, price, status) VALUES (?, 'service', 'Repair', 'Repairs', 500, 'active')").run(businessId)
  const adminData = (await request('/api/dashboards/admin', { cookie: cookies.admin })).data
  assert.deepEqual(adminData.totals, { users: 1, businesses: 1, services: 1, products: 0 })
  assert.equal(adminData.businesses[0].category, 'Repairs')
  assert.equal(adminData.services[0].businessName, 'Example shop')
  assert.equal(adminData.services[0].name, 'Repair')
  assert.deepEqual(adminData.products, [])
  assert.equal((await request('/api/dashboards/admin', { cookie: cookies.business })).status, 403)
  const newAdmin = { name: ' New Admin ', email: 'NEWADMIN@example.test', password: 'password123' }
  assert.equal((await request('/api/admin/accounts', { method: 'POST', body: newAdmin })).status, 401)
  for (const role of ['user', 'business']) {
    assert.equal((await request('/api/admin/accounts', { method: 'POST', body: newAdmin, cookie: cookies[role] })).status, 403)
  }
  assert.equal((await request('/api/admin/accounts', { method: 'POST', body: { ...newAdmin, password: 'short' }, cookie: cookies.admin })).status, 400)
  const created = await request('/api/admin/accounts', { method: 'POST', body: newAdmin, cookie: cookies.admin })
  assert.equal(created.status, 201)
  assert.equal(created.data.account.name, 'New Admin')
  assert.equal(created.data.account.email, 'newadmin@example.test')
  assert.equal(created.data.account.role, 'admin')
  assert.equal(Object.hasOwn(created.data.account, 'password_hash'), false)
  assert.equal((await request('/api/admin/accounts', { method: 'POST', body: newAdmin, cookie: cookies.admin })).status, 409)
  assert.equal((await request('/api/auth/login', { method: 'POST', body: { email: 'newadmin@example.test', password: newAdmin.password, role: 'admin' } })).status, 200)
  assert.equal((await request('/api/auth/logout', { method: 'POST', body: {}, cookie: cookies.user, origin: 'https://other.example' })).status, 403)
  assert.equal((await request('/api/auth/me', { cookie: cookies.user })).status, 200)
  assert.equal((await request('/api/auth/logout', { method: 'POST', body: {}, cookie: cookies.user })).status, 200)
  assert.equal((await request('/api/auth/me', { cookie: cookies.user })).status, 401)
  assert.equal((await request('/api/auth/me', { cookie: 'bizzconnect_session=invalid' })).status, 401)
})

test('profile and saved addresses are restricted to their owner', async (t) => {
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

  async function createAndLogin(email, role = 'user') {
    const body = { name: email, email, password: 'password123', role, ...(role === 'business' ? { businessName: 'Shop' } : {}) }
    assert.equal((await request('/api/auth/register', { method: 'POST', body })).status, 201)
    return (await request('/api/auth/login', { method: 'POST', body })).cookie
  }

  const owner = await createAndLogin('owner@example.test')
  const other = await createAndLogin('other@example.test')
  const business = await createAndLogin('shop@example.test', 'business')
  assert.equal((await request('/api/user/profile', { method: 'PATCH', body: { name: 'New Name' } })).status, 401)
  assert.equal((await request('/api/user/profile', { method: 'PATCH', body: { name: 'No' }, cookie: business })).status, 403)
  assert.equal((await request('/api/user/profile', { method: 'PATCH', body: { name: '   ' }, cookie: owner })).status, 400)
  assert.equal((await request('/api/user/profile', { method: 'PATCH', body: { name: ' New Name ' }, cookie: owner })).data.user.name, 'New Name')
  assert.equal((await request('/api/dashboards/user', { cookie: owner })).data.user.name, 'New Name')

  const address = { label: 'Home', address: 'Example Road', city: 'Pune', state: 'Maharashtra', pincode: '411001', isDefault: true }
  assert.equal((await request('/api/user/addresses', { method: 'POST', body: { ...address, pincode: '12' }, cookie: owner })).status, 400)
  const first = await request('/api/user/addresses', { method: 'POST', body: address, cookie: owner })
  assert.equal(first.status, 201)
  const second = await request('/api/user/addresses', { method: 'POST', body: { ...address, label: 'Office' }, cookie: owner })
  const list = (await request('/api/user/addresses', { cookie: owner })).data.addresses
  assert.equal(list.length, 2)
  assert.equal(list.find((item) => item.id === first.data.address.id).isDefault, 0)
  assert.equal(list.find((item) => item.id === second.data.address.id).isDefault, 1)
  assert.equal((await request(`/api/user/addresses/${first.data.address.id}`, { method: 'PUT', body: address, cookie: other })).status, 404)
  assert.equal((await request(`/api/user/addresses/${first.data.address.id}`, { method: 'DELETE', body: {}, cookie: other })).status, 404)
  assert.deepEqual((await request('/api/user/addresses', { cookie: other })).data.addresses, [])
  assert.equal((await request(`/api/user/addresses/${first.data.address.id}`, { method: 'PUT', body: { ...address, label: 'Updated' }, cookie: owner })).data.address.label, 'Updated')
  assert.equal((await request(`/api/user/addresses/${first.data.address.id}`, { method: 'DELETE', body: {}, cookie: owner })).status, 200)
  assert.equal((await request('/api/user/addresses', { cookie: owner })).data.addresses.length, 1)
})
