import test from 'node:test'
import assert from 'node:assert/strict'
import { categoryDetailUrl, categoryFilterOptions, fetchCategories, filterCategorySelection, groupCategories, readSearchParams, searchCategories } from './search.js'
import { productCategoryDetails } from './categoryData.js'

const items = [
  { category: 'Automotive', subcategory: 'Car Repair', group: 'Services' },
  { category: 'Health', subcategory: 'Dental Care' },
]

test('search parameters retain the selected type and query', () => {
  assert.deepEqual(readSearchParams('?query=Car+Repair&type=Services'), { query: 'Car Repair', type: 'Services', location: 'All locations', group: '', category: '', subcategory: '' })
  assert.equal(readSearchParams('?type=invalid', 'Products').type, 'Products')
  assert.equal(readSearchParams('?query=car').type, 'All')
  assert.equal(readSearchParams('?type=All', 'Products').type, 'All')
})

test('location parameters preserve worldwide free text and default to all locations', () => {
  const params = new URLSearchParams({ query: 'repair', location: 'São Paulo, Brazil' })
  assert.equal(readSearchParams(`?${params}`).location, 'São Paulo, Brazil')
  assert.equal(readSearchParams('?location=').location, 'All locations')
})

test('groups product and service records and splits service subcategories', () => {
  const records = [
    { type: 'service', group: 'Home & Care', category: 'Repair', subcategory: ' Plumbing ; Electrical; Plumbing ' },
    { type: 'service', group: 'Home & Care', category: 'Repair', subcategory: 'Electrical; Painting' },
    { type: 'product', group: 'Home & Care', category: 'Repair', subcategory: 'Tools' },
  ]
  assert.deepEqual(groupCategories(records, 'service'), [{
    name: 'Home & Care', categories: [{ name: 'Repair', subcategories: ['Electrical', 'Painting', 'Plumbing'] }],
  }])
  assert.deepEqual(groupCategories(records, 'product')[0].categories[0].subcategories, ['Tools'])
})

test('selection URL decodes special characters and matches exact hierarchy and service subcategory', () => {
  const records = [
    { type: 'service', group: 'Home & Care', category: 'Repair', subcategory: 'Plumbing; Electrical' },
    { type: 'service', group: 'Home & Care', category: 'Repair', subcategory: 'Electrical equipment' },
    { type: 'service', group: 'Other', category: 'Repair', subcategory: 'Electrical' },
  ]
  const params = new URLSearchParams({ type: 'Services', group: 'Home & Care', category: 'Repair', subcategory: 'Electrical' })
  const selection = readSearchParams(`?${params}`)
  assert.deepEqual(filterCategorySelection(records, selection), [records[0]])
  assert.deepEqual(filterCategorySelection(records, { group: 'Home & Care', category: 'Repair' }), records.slice(0, 2))
})

test('filter options follow the selected hierarchy and include ungrouped businesses', () => {
  const records = [
    { type: 'service', group: 'Home & Care', category: 'Repair', subcategory: 'Plumbing; Electrical' },
    { type: 'service', group: 'Home & Care', category: 'Cleaning', subcategory: 'Home cleaning' },
    { type: 'product', group: 'Tools', category: 'Repair', subcategory: 'Electrical equipment' },
    { type: 'business', category: 'Retail', subcategory: 'Shops' },
  ]
  const all = categoryFilterOptions(records, {})
  assert.deepEqual(all.groups, ['Home & Care', 'Tools'])
  assert.deepEqual(all.categories, ['Cleaning', 'Repair', 'Retail'])
  assert.ok(all.subcategories.includes('Shops'))
  const scoped = categoryFilterOptions(records, { group: 'Home & Care', category: 'Repair' })
  assert.deepEqual(scoped.categories, ['Cleaning', 'Repair'])
  assert.deepEqual(scoped.subcategories, ['Electrical', 'Plumbing'])
  assert.deepEqual(categoryFilterOptions(records, { group: 'Missing' }).categories, [])
})

test('detail links preserve the selected service subcategory only when it belongs to the record', () => {
  const item = { id: 'id & 1', type: 'service', subcategory: 'Repair; Care & support' }
  const url = new URL(categoryDetailUrl(item, 'Care & support'), 'http://example.test')
  assert.equal(url.pathname, '/service')
  assert.equal(url.searchParams.get('id'), 'id & 1')
  assert.equal(url.searchParams.get('subcategory'), 'Care & support')
  assert.equal(new URL(categoryDetailUrl(item, 'Care'), 'http://example.test').searchParams.has('subcategory'), false)
})

test('product category details describe the actual hierarchy and handle new departments', () => {
  const known = productCategoryDetails({ subcategory: 'iPhones', category: 'Smartphones', group: 'Mobiles & Accessories' })
  assert.match(known.description, /iPhones.*Smartphones.*Mobiles & Accessories/)
  assert.match(known.description, /mobile phones and accessories/)
  const unknown = productCategoryDetails({ subcategory: 'Widgets', category: 'Parts', group: 'New department' })
  assert.match(unknown.description, /Widgets.*Parts.*New department/)
  assert.match(unknown.description, /related product categories/)
})

test('category search matches all terms', () => {
  assert.deepEqual(searchCategories(items, 'repair CAR'), [items[0]])
  assert.deepEqual(searchCategories(items, 'missing'), [])
  assert.deepEqual(searchCategories(items, 'services'), [items[0]])
  assert.deepEqual(searchCategories(items, '  '), items)
})

test('fetches all pages of the selected type', async () => {
  const calls = []
  const request = async (url) => {
    calls.push(url)
    return calls.length === 1 ? { categories: [items[0]], hasMore: true } : { categories: [items[1]], hasMore: false }
  }
  assert.deepEqual(await fetchCategories('service', request), items)
  assert.equal(new URL(calls[0], 'http://example.test').searchParams.get('type'), 'service')
  assert.match(calls[1], /offset=1/)
})

test('fetches all types without a type filter', async () => {
  let url
  await fetchCategories(undefined, async (value) => { url = value; return { categories: items, hasMore: false } })
  assert.equal(new URL(url, 'http://example.test').searchParams.has('type'), false)
})

test('rejects invalid pagination instead of displaying incomplete data', async () => {
  await assert.rejects(fetchCategories('business', async () => ({ categories: [], hasMore: true })), /invalid page/)
})
