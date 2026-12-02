import { createServerApp } from './app.js'
import { openDatabase } from './models/database.js'
import { MongoClient } from 'mongodb'

const port = Number(process.env.PORT || 3001)
const host = process.env.HOST || '127.0.0.1'
const mongo = process.env.MONGODB_URI ? new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 }) : null
async function getCategoryCollection() {
  if (!mongo || !process.env.MONGODB_DATABASE || !process.env.MONGODB_COLLECTION) {
    throw new Error('MongoDB category settings are missing.')
  }
  await mongo.connect()
  return mongo.db(process.env.MONGODB_DATABASE).collection(process.env.MONGODB_COLLECTION)
}
const app = createServerApp({ getDatabase: openDatabase, secureCookies: process.env.NODE_ENV === 'production', getCategoryCollection })

app.listen(port, host, () => {
  console.log(`Authentication server listening on http://${host}:${port}`)
})
