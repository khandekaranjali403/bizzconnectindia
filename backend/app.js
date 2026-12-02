import express from 'express'
import { createApp } from './auth/app.js'
import { categoryRoutes } from './businesses/categories.js'

export function createServerApp({ getDatabase, getCategoryCollection, secureCookies = false }) {
  const app = express()
  app.disable('x-powered-by')
  let accountApp

  app.use('/api/catalog', categoryRoutes(getCategoryCollection))
  app.use((req, res, next) => {
    if (!accountApp) {
      try {
        accountApp = createApp(getDatabase(), { secureCookies, getCategoryCollection })
      } catch (error) {
        console.error('Unable to initialize account database:', error)
        return res.status(503).json({ error: 'Account services are temporarily unavailable.' })
      }
    }
    return accountApp(req, res, next)
  })

  return app
}
