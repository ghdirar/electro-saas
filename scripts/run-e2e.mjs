#!/usr/bin/env node
// e2e tests submit real orders/trade-ins/repairs and must never touch
// production. @astrojs/cloudflare's dev runtime (via wrangler/Miniflare)
// reads `.env.local` directly for its worker bindings - overriding it via
// process.env (e.g. Playwright's webServer.env) is NOT enough, it still
// reports "Using secrets defined in .env.local" and uses that file's values
// regardless. So this wrapper temporarily swaps .env.local's *content* for
// the local Supabase stack's well-known local-dev demo keys, runs
// Playwright, and always restores the original file afterwards (even on
// failure/interruption) so a real .env.local is never left overwritten.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const ENV_PATH = new URL('../.env.local', import.meta.url)

const LOCAL_ENV = `PUBLIC_SUPABASE_URL=http://127.0.0.1:54331
PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0
`

const hadFile = existsSync(ENV_PATH)
const original = hadFile ? readFileSync(ENV_PATH, 'utf8') : null

function restore() {
  if (hadFile) writeFileSync(ENV_PATH, original)
  else {
    try {
      execSync(`rm -f "${ENV_PATH.pathname.replace(/^\/([A-Za-z]):/, '$1:')}"`)
    } catch {}
  }
}

process.on('exit', restore)
process.on('SIGINT', () => process.exit(130))
process.on('SIGTERM', () => process.exit(143))

try {
  writeFileSync(ENV_PATH, LOCAL_ENV)
  // e2e tests place real orders/trade-ins/repairs against the local stack,
  // which permanently consumes seeded stock (e.g. a variant's quantity) run
  // after run - reset to the pristine seed every time so tests stay
  // deterministic regardless of how many times this has run before.
  execFileSync('npx', ['supabase', 'db', 'reset'], { stdio: 'inherit', shell: true })
  execFileSync('npx', ['playwright', 'test', ...process.argv.slice(2)], { stdio: 'inherit', shell: true })
} catch (err) {
  process.exitCode = err?.status ?? 1
}
