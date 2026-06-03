import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

declare global {
  // Prevent multiple Pool instances in dev hot-reload
  var __pgPool: Pool | undefined
}

const pool =
  global.__pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    ssl:
      process.env.DATABASE_URL?.includes('neon.tech') ||
      process.env.DATABASE_URL?.includes('sslmode=require')
        ? { rejectUnauthorized: false }
        : false,
  })

if (process.env.NODE_ENV !== 'production') global.__pgPool = pool

export const db = drizzle(pool, { schema })

// Helper types
export type User = typeof schema.users.$inferSelect
export type NewUser = typeof schema.users.$inferInsert
export type Video = typeof schema.videos.$inferSelect
export type NewVideo = typeof schema.videos.$inferInsert
export type BrandKit = typeof schema.brandKits.$inferSelect
export type NewBrandKit = typeof schema.brandKits.$inferInsert
export type VoiceClone = typeof schema.voiceClones.$inferSelect
export type BulkJob = typeof schema.bulkJobs.$inferSelect
export type ApiKey = typeof schema.apiKeys.$inferSelect