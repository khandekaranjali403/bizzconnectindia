import { Router } from 'express'

const isText = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max
const optionalText = (value, max) => typeof value === 'string' && value.trim().length <= max

function validWebsite(value) {
  if (!value) return true
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol)
  } catch {
    return false
  }
}

function readProfile(db, userId) {
  return db.prepare(`
    SELECT users.name, users.email, users.business_name AS businessName,
      COALESCE(business_profiles.category, '') AS category,
      COALESCE(business_profiles.phone, '') AS phone,
      COALESCE(business_profiles.website, '') AS website,
      COALESCE(business_profiles.description, '') AS description
    FROM users LEFT JOIN business_profiles ON business_profiles.user_id = users.id
    WHERE users.id = ?
  `).get(userId)
}

function listingValues(body, type) {
  if (!body || !isText(body.name, 100) || !isText(body.category, 100) ||
      !optionalText(body.description, 500) || !Number.isSafeInteger(body.price) ||
      body.price < 0 || body.price > 100000000 || !['active', 'inactive'].includes(body.status)) return null
  if (type === 'product' && (!Number.isSafeInteger(body.stock) || body.stock < 0 || body.stock > 10000000)) return null
  return [body.name.trim(), body.category.trim(), body.description.trim(), body.price, type === 'product' ? body.stock : null, body.status]
}

export function businessRoutes(db, requireRole) {
  const router = Router()
  router.use(requireRole('business'))

  router.get('/profile', (req, res) => res.json({ profile: readProfile(db, req.user.id) }))

  router.put('/profile', (req, res, next) => {
    const { name, businessName, category, phone, website, description } = req.body || {}
    if (!isText(name, 100) || !isText(businessName, 100) ||
        !optionalText(category, 100) || !optionalText(phone, 30) ||
        !optionalText(website, 250) || !validWebsite(website.trim()) || !optionalText(description, 500)) {
      return res.status(400).json({ error: 'Check the business details and enter a valid website URL beginning with http:// or https://.' })
    }
    let started = false
    try {
      db.exec('BEGIN')
      started = true
      db.prepare('UPDATE users SET name = ?, business_name = ? WHERE id = ?').run(name.trim(), businessName.trim(), req.user.id)
      db.prepare(`
        INSERT INTO business_profiles (user_id, category, phone, website, description) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET category = excluded.category, phone = excluded.phone,
          website = excluded.website, description = excluded.description
      `).run(req.user.id, category.trim(), phone.trim(), website.trim(), description.trim())
      db.exec('COMMIT')
      return res.json({ profile: readProfile(db, req.user.id) })
    } catch (error) {
      if (started) db.exec('ROLLBACK')
      return next(error)
    }
  })

  router.param('type', (req, res, next, type) => {
    if (!['service', 'product'].includes(type)) return res.status(404).json({ error: 'Listing type not found.' })
    next()
  })

  router.get('/listings/:type', (req, res) => {
    const listings = db.prepare('SELECT id, name, category, description, price, stock, status FROM business_listings WHERE user_id = ? AND type = ? ORDER BY id DESC').all(req.user.id, req.params.type)
    return res.json({ listings })
  })

  router.post('/listings/:type', (req, res) => {
    const values = listingValues(req.body, req.params.type)
    if (!values) return res.status(400).json({ error: 'Enter valid listing details, a non-negative whole-number price and stock.' })
    const result = db.prepare('INSERT INTO business_listings (name, category, description, price, stock, status, user_id, type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(...values, req.user.id, req.params.type)
    const listing = db.prepare('SELECT id, name, category, description, price, stock, status FROM business_listings WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, req.user.id)
    return res.status(201).json({ listing })
  })

  router.put('/listings/:type/:id', (req, res) => {
    const values = listingValues(req.body, req.params.type)
    if (!values) return res.status(400).json({ error: 'Enter valid listing details, a non-negative whole-number price and stock.' })
    const id = Number(req.params.id)
    if (!Number.isSafeInteger(id) || id < 1) return res.status(404).json({ error: 'Listing not found.' })
    const result = db.prepare('UPDATE business_listings SET name = ?, category = ?, description = ?, price = ?, stock = ?, status = ? WHERE id = ? AND user_id = ? AND type = ?').run(...values, id, req.user.id, req.params.type)
    if (!result.changes) return res.status(404).json({ error: 'Listing not found.' })
    const listing = db.prepare('SELECT id, name, category, description, price, stock, status FROM business_listings WHERE id = ? AND user_id = ?').get(id, req.user.id)
    return res.json({ listing })
  })

  router.delete('/listings/:type/:id', (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isSafeInteger(id) || id < 1) return res.status(404).json({ error: 'Listing not found.' })
    const result = db.prepare('DELETE FROM business_listings WHERE id = ? AND user_id = ? AND type = ?').run(id, req.user.id, req.params.type)
    if (!result.changes) return res.status(404).json({ error: 'Listing not found.' })
    return res.json({ message: 'Listing deleted.' })
  })

  return router
}
