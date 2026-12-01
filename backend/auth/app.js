import { createHash, randomBytes } from 'node:crypto'
import express from 'express'
import { hashPassword, validatePassword, verifyPassword } from './password.js'
import { businessRoutes } from '../businesses/routes.js'
import { categoryRoutes } from '../businesses/categories.js'

const SESSION_MS = 8 * 60 * 60 * 1000
const cookieName = 'bizzconnect_session'
const publicRoles = ['user', 'business']
const roles = [...publicRoles, 'admin']
const tokenHash = (token) => createHash('sha256').update(token).digest('hex')

function getToken(req) {
  const cookie = (req.headers.cookie || '').split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`))
  const token = cookie?.slice(cookieName.length + 1)
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null
}

function sessionCookie(token, secure, maxAge) {
  return `${cookieName}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure ? '; Secure' : ''}`
}

function safeUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, businessName: user.business_name }
}

function validEmail(value) {
  return typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function isText(value, maxLength = 100) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength
}

export function createApp(db, { secureCookies = false, getCategoryCollection = async () => { throw new Error('MongoDB is not configured.') } } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '16kb' }))

  app.use('/api', (req, res, next) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      if (!req.is('application/json')) return res.status(415).json({ error: 'JSON content is required.' })
      const origin = req.get('origin')
      if (!origin || !['http', 'https'].some((scheme) => origin === `${scheme}://${req.get('host')}`)) {
        return res.status(403).json({ error: 'Request origin is not allowed.' })
      }
    }
    next()
  })

  const attempts = new Map()
  function limitAuth(req, res, next) {
    const now = Date.now()
    for (const [key, value] of attempts) {
      if (value.reset <= now) attempts.delete(key)
    }
    const key = req.ip
    const entry = attempts.get(key) || { count: 0, reset: now + 15 * 60 * 1000 }
    entry.count += 1
    attempts.set(key, entry)
    if (entry.count > 30) return res.status(429).json({ error: 'Too many attempts. Please try again later.' })
    next()
  }

  function currentUser(req) {
    const token = getToken(req)
    if (!token) return null
    return db.prepare(`
      SELECT users.id, users.name, users.email, users.role, users.business_name
      FROM sessions JOIN users ON sessions.user_id = users.id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ?
    `).get(tokenHash(token), Date.now())
  }

  function requireRole(role) {
    return (req, res, next) => {
      const user = currentUser(req)
      if (!user) return res.status(401).json({ error: 'Please log in to continue.' })
      if (user.role !== role) return res.status(403).json({ error: 'You do not have permission to access this dashboard.' })
      req.user = user
      next()
    }
  }

  app.post('/api/auth/register', limitAuth, async (req, res, next) => {
    try {
      const { name, email, password, role, businessName } = req.body || {}
      if (!publicRoles.includes(role) || !isText(name) || !validEmail(email) ||
          !validatePassword(password) || (role === 'business' && !isText(businessName))) {
        return res.status(400).json({ error: 'Provide a name, valid email, password of 8–128 characters, and valid account details.' })
      }
      const normalizedEmail = email.trim().toLowerCase()
      if (db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail)) {
        return res.status(409).json({ error: 'An account with this email already exists.' })
      }
      const passwordHash = await hashPassword(password)
      try {
        db.prepare('INSERT INTO users (name, email, role, password_hash, business_name) VALUES (?, ?, ?, ?, ?)')
          .run(name.trim(), normalizedEmail, role, passwordHash, role === 'business' ? businessName.trim() : null)
      } catch (error) {
        if (error.code === 'ERR_SQLITE_ERROR' && error.message.includes('UNIQUE constraint failed')) {
          return res.status(409).json({ error: 'An account with this email already exists.' })
        }
        throw error
      }
      return res.status(201).json({ message: 'Account created. Please log in.' })
    } catch (error) { next(error) }
  })

  app.post('/api/auth/login', limitAuth, async (req, res, next) => {
    try {
      const { email, password, role } = req.body || {}
      if (!validEmail(email) || typeof password !== 'string' || password.length > 128 || !roles.includes(role)) {
        return res.status(400).json({ error: 'Enter your email, password and account type.' })
      }
      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase())
      if (!user || user.role !== role || !(await verifyPassword(password, user.password_hash))) {
        return res.status(401).json({ error: 'Invalid email, password or account type.' })
      }
      const oldToken = getToken(req)
      if (oldToken) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(oldToken))
      const token = randomBytes(32).toString('hex')
      db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now())
      db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(tokenHash(token), user.id, Date.now() + SESSION_MS)
      res.setHeader('Set-Cookie', sessionCookie(token, secureCookies, SESSION_MS / 1000))
      return res.json({ user: safeUser(user) })
    } catch (error) { next(error) }
  })

  app.get('/api/auth/me', (req, res) => {
    const user = currentUser(req)
    if (!user) return res.status(401).json({ error: 'Please log in to continue.' })
    return res.json({ user: safeUser(user) })
  })

  app.post('/api/auth/logout', (req, res) => {
    const token = getToken(req)
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token))
    res.setHeader('Set-Cookie', sessionCookie('', secureCookies, 0))
    res.json({ message: 'Logged out.' })
  })

  for (const role of roles) {
    app.get(`/api/dashboards/${role}`, requireRole(role), (req, res) => {
      if (role === 'admin') {
        // Keep account and listing previews bounded; totals are queried separately.
        const users = db.prepare('SELECT id, name, email, role, business_name, created_at FROM users ORDER BY id DESC LIMIT 100').all()
        const businesses = db.prepare(`
          SELECT users.id, users.name, users.email, users.business_name AS businessName,
            users.created_at AS createdAt, COALESCE(business_profiles.category, '') AS category
          FROM users LEFT JOIN business_profiles ON business_profiles.user_id = users.id
          WHERE users.role = 'business' ORDER BY users.id DESC LIMIT 100
        `).all()
        const listings = db.prepare(`
          SELECT business_listings.id, business_listings.type, business_listings.name,
            business_listings.category, business_listings.price, business_listings.status,
            users.business_name AS businessName
          FROM business_listings JOIN users ON users.id = business_listings.user_id
          WHERE business_listings.type = ? ORDER BY business_listings.id DESC LIMIT 100
        `)
        const count = (sql, ...args) => db.prepare(sql).get(...args).total
        const totals = {
          users: count("SELECT COUNT(*) AS total FROM users WHERE role = 'user'"),
          businesses: count("SELECT COUNT(*) AS total FROM users WHERE role = 'business'"),
          services: count("SELECT COUNT(*) AS total FROM business_listings WHERE type = 'service'"),
          products: count("SELECT COUNT(*) AS total FROM business_listings WHERE type = 'product'"),
        }
        return res.json({
          user: safeUser(req.user),
          accounts: users.map((account) => ({ ...safeUser(account), createdAt: account.created_at })),
          businesses, services: listings.all('service'), products: listings.all('product'), totals,
        })
      }
      return res.json({ user: safeUser(req.user) })
    })
  }

  // Public registration never grants admin access; only an existing admin can provision another.
  app.post('/api/admin/accounts', requireRole('admin'), limitAuth, async (req, res, next) => {
    try {
      const { name, email, password } = req.body || {}
      if (!isText(name) || !validEmail(email) || !validatePassword(password)) {
        return res.status(400).json({ error: 'Enter a name, valid email and password of 8–128 characters.' })
      }
      const normalizedEmail = email.trim().toLowerCase()
      if (db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail)) {
        return res.status(409).json({ error: 'An account with this email already exists.' })
      }
      const passwordHash = await hashPassword(password)
      let result
      try {
        result = db.prepare("INSERT INTO users (name, email, role, password_hash) VALUES (?, ?, 'admin', ?)").run(name.trim(), normalizedEmail, passwordHash)
      } catch (error) {
        if (error.code === 'ERR_SQLITE_ERROR' && error.message.includes('UNIQUE constraint failed')) {
          return res.status(409).json({ error: 'An account with this email already exists.' })
        }
        throw error
      }
      const account = db.prepare('SELECT id, name, email, role, business_name, created_at FROM users WHERE id = ?').get(result.lastInsertRowid)
      return res.status(201).json({ account: { ...safeUser(account), createdAt: account.created_at } })
    } catch (error) { next(error) }
  })

  app.use('/api/catalog', categoryRoutes(getCategoryCollection))
  app.use('/api/business', businessRoutes(db, requireRole))

  app.patch('/api/user/profile', requireRole('user'), (req, res) => {
    const { name } = req.body || {}
    if (!isText(name)) return res.status(400).json({ error: 'Enter a name of up to 100 characters.' })
    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name.trim(), req.user.id)
    const user = { ...req.user, name: name.trim() }
    return res.json({ user: safeUser(user) })
  })

  function addressValues(body) {
    if (!body || !isText(body.label, 50) || !isText(body.address, 250) ||
        !isText(body.city, 100) || !isText(body.state, 100) ||
        typeof body.pincode !== 'string' || !/^\d{6}$/.test(body.pincode.trim()) ||
        typeof body.isDefault !== 'boolean') return null
    return [body.label.trim(), body.address.trim(), body.city.trim(), body.state.trim(), body.pincode.trim(), body.isDefault ? 1 : 0]
  }

  const addressFields = 'id, label, address, city, state, pincode, is_default AS isDefault'
  app.get('/api/user/addresses', requireRole('user'), (req, res) => {
    const addresses = db.prepare(`SELECT ${addressFields} FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC`).all(req.user.id)
    return res.json({ addresses })
  })

  app.post('/api/user/addresses', requireRole('user'), (req, res, next) => {
    const values = addressValues(req.body)
    if (!values) return res.status(400).json({ error: 'Enter a label, address, city, state and six-digit PIN code.' })
    try {
      db.exec('BEGIN')
      if (values[5]) db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id)
      const result = db.prepare('INSERT INTO addresses (label, address, city, state, pincode, is_default, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)').run(...values, req.user.id)
      const address = db.prepare(`SELECT ${addressFields} FROM addresses WHERE id = ? AND user_id = ?`).get(result.lastInsertRowid, req.user.id)
      db.exec('COMMIT')
      return res.status(201).json({ address })
    } catch (error) {
      db.exec('ROLLBACK')
      return next(error)
    }
  })

  app.put('/api/user/addresses/:id', requireRole('user'), (req, res, next) => {
    const values = addressValues(req.body)
    if (!values) return res.status(400).json({ error: 'Enter a label, address, city, state and six-digit PIN code.' })
    const id = Number(req.params.id)
    if (!Number.isSafeInteger(id) || id < 1 || !db.prepare('SELECT id FROM addresses WHERE id = ? AND user_id = ?').get(id, req.user.id)) {
      return res.status(404).json({ error: 'Address not found.' })
    }
    try {
      db.exec('BEGIN')
      if (values[5]) db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id)
      db.prepare('UPDATE addresses SET label = ?, address = ?, city = ?, state = ?, pincode = ?, is_default = ? WHERE id = ? AND user_id = ?').run(...values, id, req.user.id)
      const address = db.prepare(`SELECT ${addressFields} FROM addresses WHERE id = ? AND user_id = ?`).get(id, req.user.id)
      db.exec('COMMIT')
      return res.json({ address })
    } catch (error) {
      db.exec('ROLLBACK')
      return next(error)
    }
  })

  app.delete('/api/user/addresses/:id', requireRole('user'), (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isSafeInteger(id) || id < 1) return res.status(404).json({ error: 'Address not found.' })
    const result = db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(id, req.user.id)
    if (!result.changes) return res.status(404).json({ error: 'Address not found.' })
    return res.json({ message: 'Address deleted.' })
  })

  app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON request.' })
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' })
    console.error(error)
    if (res.headersSent) return next(error)
    return res.status(500).json({ error: 'An unexpected server error occurred.' })
  })

  return app
}
