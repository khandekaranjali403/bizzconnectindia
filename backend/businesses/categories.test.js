import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../auth/app.js'
import { openDatabase } from '../models/database.js'

test('public categories expose only selected fields and support pagination and types', async (t) => {
  const db = openDatabase(':memory:')
  const rows = [
    { _id: 1, Category: 'Business', Subcategory: 'Shop', secret: 'private' },
    { _id: 2, 'Service Type': 'Home', 'Service Category': 'Repairs', 'Service Subcategories': 'Plumbing', secret: 'private' },
    { _id: 3, 'Product Department': 'Home', 'Product Category': 'Tools', 'Product Subcategory': 'Hand tools' },
  ]
  let projection
  const collection = {
    find(filter, options) {
      projection = options.projection
      const matches = rows.filter((row) => filter.$or.some((shape) => Object.keys(shape).every((key) => typeof row[key] === 'string')))
      let offset = 0
      let limit = matches.length
      const cursor = {
        sort() { return cursor },
        skip(value) { offset = value; return cursor },
        limit(value) { limit = value; return cursor },
        async toArray() { return matches.slice(offset, offset + limit) },
      }
      return cursor
    },
  }
  const server = createApp(db, { getCategoryCollection: async () => collection }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); db.close() })
  const base = `http://127.0.0.1:${server.address().port}`

  const page = await (await fetch(`${base}/api/catalog/categories?limit=2`)).json()
  assert.deepEqual(page, { categories: [{ id: '1', type: 'business', category: 'Business', subcategory: 'Shop' }, { id: '2', type: 'service', category: 'Repairs', subcategory: 'Plumbing', group: 'Home' }], offset: 0, limit: 2, hasMore: true })
  assert.equal(Object.hasOwn(projection, 'secret'), false)
  const next = await (await fetch(`${base}/api/catalog/categories?limit=2&offset=2`)).json()
  assert.equal(next.categories[0].type, 'product')
  assert.equal(next.hasMore, false)
  const service = await (await fetch(`${base}/api/catalog/categories?type=service`)).json()
  assert.deepEqual(service.categories.map((row) => row.type), ['service'])
  for (const query of ['type=admin', 'limit=0', 'limit=101', 'offset=-1', 'limit=1&limit=2']) {
    assert.equal((await fetch(`${base}/api/catalog/categories?${query}`)).status, 400)
  }
})

test('category API returns an explicit error when MongoDB is unavailable', async (t) => {
  const db = openDatabase(':memory:')
  const server = createApp(db).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); db.close() })
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/catalog/categories`)
  assert.equal(response.status, 503)
  assert.deepEqual(await response.json(), { error: 'Category data is temporarily unavailable.' })
})
