import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Astro/Vite's dev server lazily compiles each route's client bundle on
  // its first-ever request in a session, and can trigger one full-page HMR
  // reload mid-test the first time a route is hit (wiping in-progress form
  // state) - a one-time dev-server warm-up hiccup, not a real bug. One retry
  // (locally too, not just CI) lets that settle instead of chasing it with
  // ever more defensive test code.
  retries: process.env.CI ? 2 : 1,
  // A single local `astro dev` process backs every worker here (no CI farm
  // yet), and React islands (client:load) hydrate shortly after first
  // paint - heavy worker concurrency delays that hydration past the default
  // action timeout, making `.fill()` write into a not-yet-hydrated, still
  // uncontrolled input that React then resets to empty. One worker avoids
  // that race; revisit once this runs against a dedicated CI server.
  workers: 1,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:4321',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env.CI,
    // .env.local points at production, and e2e tests submit real
    // orders/trade-ins/repairs that must never land there. Passing env vars
    // here isn't enough on its own - @astrojs/cloudflare's dev runtime
    // (wrangler/Miniflare) reads `.env.local` itself regardless of
    // process.env - so `npm run e2e` (scripts/run-e2e.mjs) temporarily
    // swaps the file's content for the local stack before this command
    // runs, and always restores it afterwards. This block is a harmless,
    // redundant belt-and-suspenders in case that ever changes.
    env: {
      PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54331',
      PUBLIC_SUPABASE_ANON_KEY:
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0',
    },
  },
  projects: [
    { name: 'chromium-fr', use: { ...devices['Desktop Chrome'], locale: 'fr-FR' } },
    { name: 'chromium-ar', use: { ...devices['Desktop Chrome'], locale: 'ar-DZ' } },
  ],
})
