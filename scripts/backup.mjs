#!/usr/bin/env node
// Exports a full SQL dump of the production database via the Supabase CLI
// (schema + data, pg_dump under the hood). Requires the project to be
// linked (`supabase link`) and the DB password available to the CLI
// (SUPABASE_DB_PASSWORD env var, or it will prompt).
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'

const dir = new URL('../backups/', import.meta.url)
mkdirSync(dir, { recursive: true })

const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
const outPath = new URL(`backup-${timestamp}.sql`, dir)

console.log(`Dumping production database to ${outPath.pathname}...`)
execFileSync('npx', ['supabase', 'db', 'dump', '--remote', '-f', outPath.pathname], {
  stdio: 'inherit',
  shell: true,
})
console.log('Done.')
