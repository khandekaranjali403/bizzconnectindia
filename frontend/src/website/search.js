export const searchTypes = ['Businesses', 'Services', 'Products']

export function categoryDetailUrl(item, selectedSubcategory = '') {
  const params = new URLSearchParams({ id: item.id })
  if (selectedSubcategory && subcategories(item).includes(selectedSubcategory)) {
    params.set('subcategory', selectedSubcategory)
  }
  return `/${item.type}?${params}`
}

export function readSearchParams(search, defaultType = 'All') {
  const params = new URLSearchParams(search)
  const type = params.get('type')
  const location = params.get('location')
  return {
    type: type === 'All' || searchTypes.includes(type) ? type : defaultType,
    query: params.get('query') || '',
    location: location || 'All locations',
    group: params.get('group') || '',
    category: params.get('category') || '',
    subcategory: params.get('subcategory') || '',
  }
}

export function subcategories(item) {
  return (item.type === 'service' ? item.subcategory.split(';') : [item.subcategory])
    .map((value) => value.trim()).filter(Boolean)
}

export function groupCategories(items, type) {
  const groups = new Map()
  for (const item of items) {
    if (item.type !== type || !item.group?.trim() || !item.category?.trim()) continue
    const group = item.group.trim()
    const category = item.category.trim()
    if (!groups.has(group)) groups.set(group, new Map())
    const categories = groups.get(group)
    if (!categories.has(category)) categories.set(category, new Set())
    for (const subcategory of subcategories(item)) categories.get(category).add(subcategory)
  }
  const alphabetically = (a, b) => a.localeCompare(b)
  return [...groups].sort(([a], [b]) => alphabetically(a, b)).map(([name, categories]) => ({
    name,
    categories: [...categories].sort(([a], [b]) => alphabetically(a, b)).map(([name, values]) => ({
      name, subcategories: [...values].sort(alphabetically),
    })),
  }))
}

export function filterCategorySelection(items, { group, category, subcategory }) {
  return items.filter((item) =>
    (!group || item.group?.trim() === group) &&
    (!category || item.category.trim() === category) &&
    (!subcategory || subcategories(item).includes(subcategory)))
}

export function categoryFilterOptions(items, { group, category }) {
  const sorted = (values) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const inGroup = filterCategorySelection(items, { group })
  const inCategory = filterCategorySelection(inGroup, { category })
  return {
    groups: sorted(items.map((item) => item.group?.trim())),
    categories: sorted(inGroup.map((item) => item.category.trim())),
    subcategories: sorted(inCategory.flatMap(subcategories)),
  }
}

export function searchCategories(items, query) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return items.filter((item) => {
    const text = `${item.category} ${item.subcategory} ${item.group || ''}`.toLowerCase()
    return terms.every((term) => text.includes(term))
  })
}

export async function fetchCategories(type, request, signal) {
  const categories = []
  let offset = 0
  let hasMore = true
  while (hasMore) {
    const params = new URLSearchParams({ limit: '100', offset: String(offset) })
    if (type) params.set('type', type)
    const page = await request(`/api/catalog/categories?${params}`, { signal })
    if (!Array.isArray(page.categories) || typeof page.hasMore !== 'boolean' || (page.hasMore && page.categories.length === 0)) {
      throw new Error('The category service returned an invalid page.')
    }
    categories.push(...page.categories)
    offset += page.categories.length
    hasMore = page.hasMore
    if (hasMore && offset > 1000000) throw new Error('Too many category records to load.')
  }
  return categories
}
