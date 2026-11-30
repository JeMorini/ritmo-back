import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is required')

/** Em Vercel (serverless) usa 1 conexão e desliga prepared statements (PgBouncer/Neon). */
const isServerless = Boolean(process.env.VERCEL)

const client = postgres(url, {
  max: isServerless ? 1 : 10,
  idle_timeout: isServerless ? 20 : 0,
  max_lifetime: isServerless ? 60 * 30 : 0,
  prepare: !isServerless,
})

export const db = drizzle(client, { schema })
