import { Router } from 'express'

const schemas = {
  business: { category: 'Category', subcategory: 'Subcategory' },
  service: { category: 'Service Category', subcategory: 'Service Subcategories', group: 'Service Type' },
  product: { category: 'Product Category', subcategory: 'Product Subcategory', group: 'Product Department' },
}

export function categoryRoutes(getCollection) {
  const router = Router()
  router.get('/categories', async (req, res) => {
    const type = req.query.type
    const limitText = req.query.limit === undefined ? '50' : req.query.limit
    const offsetText = req.query.offset === undefined ? '0' : req.query.offset
    if ((type !== undefined && (typeof type !== 'string' || !Object.hasOwn(schemas, type))) ||
        typeof limitText !== 'string' || !/^[1-9]\d*$/.test(limitText) ||
        typeof offsetText !== 'string' || !/^(0|[1-9]\d*)$/.test(offsetText) ||
        !Number.isSafeInteger(Number(limitText)) || Number(limitText) > 100 ||
        !Number.isSafeInteger(Number(offsetText)) || Number(offsetText) > 1000000) {
      return res.status(400).json({ error: 'Use a valid type, limit (1–100), and offset (0–1000000).' })
    }

    const limit = Number(limitText)
    const offset = Number(offsetText)
    const selected = type ? [type] : Object.keys(schemas)
    // Match known record shapes and project only the fields intended for public display.
    const filter = { $or: selected.map((key) => ({ [schemas[key].category]: { $type: 'string' }, [schemas[key].subcategory]: { $type: 'string' } })) }
    const projection = { _id: 1, Category: 1, Subcategory: 1, 'Service Type': 1, 'Service Category': 1, 'Service Subcategories': 1, 'Product Department': 1, 'Product Category': 1, 'Product Subcategory': 1 }
    try {
      const collection = await getCollection()
      const documents = await collection.find(filter, { projection }).sort({ _id: 1 }).skip(offset).limit(limit + 1).toArray()
      const categories = documents.slice(0, limit).map((document) => {
        const recordType = selected.find((key) => typeof document[schemas[key].category] === 'string' && typeof document[schemas[key].subcategory] === 'string')
        const schema = schemas[recordType]
        return { id: String(document._id), type: recordType, category: document[schema.category], subcategory: document[schema.subcategory], ...(schema.group && typeof document[schema.group] === 'string' ? { group: document[schema.group] } : {}) }
      })
      return res.json({ categories, offset, limit, hasMore: documents.length > limit })
    } catch (error) {
      console.error('Unable to fetch MongoDB categories:', error.message)
      return res.status(503).json({ error: 'Category data is temporarily unavailable.' })
    }
  })
  return router
}
