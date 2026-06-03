#!/usr/bin/env node
/**
 * setup-db.mjs
 * Run this instead of `npm run db:push` if drizzle-kit gives errors on Windows.
 *
 * Usage:
 *   node setup-db.mjs
 *
 * Requires DATABASE_URL in .env.local
 */

import { readFileSync, existsSync } from 'fs'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// --- Load .env.local manually ---
const envPath = path.join(__dirname, '.env.local')
if (!existsSync(envPath)) {
  console.error('\n❌  .env.local not found!')
  console.error('    Copy .env.example to .env.local and fill in DATABASE_URL\n')
  process.exit(1)
}

const envContent = readFileSync(envPath, 'utf8')
for (const line of envContent.split('\n')) {
  const trimmed = line.trim()
  if (!trimmed || trimmed.startsWith('#')) continue
  const eqIdx = trimmed.indexOf('=')
  if (eqIdx === -1) continue
  const key = trimmed.slice(0, eqIdx).trim()
  const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '')
  if (!process.env[key]) process.env[key] = val
}

const DATABASE_URL = process.env.DATABASE_URL
if (!DATABASE_URL) {
  console.error('\n❌  DATABASE_URL is not set in .env.local\n')
  process.exit(1)
}

// --- Import pg ---
const require = createRequire(import.meta.url)
let pg
try {
  pg = require('pg')
} catch {
  console.error('\n❌  pg package not found. Run: npm install\n')
  process.exit(1)
}

const { Pool } = pg

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: DATABASE_URL.includes('neon.tech') || DATABASE_URL.includes('sslmode=require')
    ? { rejectUnauthorized: false }
    : false,
})

// --- Read SQL file ---
const sqlPath = path.join(__dirname, 'drizzle', '0000_init.sql')
if (!existsSync(sqlPath)) {
  console.error('\n❌  drizzle/0000_init.sql not found!\n')
  process.exit(1)
}
const sql = readFileSync(sqlPath, 'utf8')

async function main() {
  console.log('\n🔌  Connecting to database...')
  const client = await pool.connect()

  try {
    console.log('📦  Running schema migration...\n')

    // Split by statements and run each
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'))

    let count = 0
    for (const stmt of statements) {
      try {
        await client.query(stmt)
        // Extract table name from CREATE TABLE statement for logging
        const match = stmt.match(/CREATE (?:TABLE|INDEX)[^\s]* (?:IF NOT EXISTS )?"?(\w+)"?/i)
        if (match) {
          console.log(`  ✅  ${match[1]}`)
          count++
        }
      } catch (err) {
        // Ignore "already exists" errors
        if (err.code === '42P07' || err.code === '42P01') continue
        console.warn(`  ⚠️  Warning: ${err.message.split('\n')[0]}`)
      }
    }

    console.log(`\n🎉  Done! Created/verified ${count} database objects.`)
    console.log('\nNext steps:')
    console.log('  npm run dev       → Start development server')
    console.log('  npm run db:studio → Open Drizzle Studio (visual DB browser)\n')

  } finally {
    client.release()
    await pool.end()
  }
}

main().catch(err => {
  console.error('\n❌  Database setup failed:\n', err.message)
  console.error('\nTroubleshooting:')
  console.error('  1. Check your DATABASE_URL in .env.local')
  console.error('  2. Make sure your Neon database is active at https://console.neon.tech')
  console.error('  3. Try running the SQL manually in the Neon SQL Editor:')
  console.error('     drizzle/0000_init.sql\n')
  process.exit(1)
})
