import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:4321',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium-fr', use: { ...devices['Desktop Chrome'], locale: 'fr-FR' } },
    { name: 'chromium-ar', use: { ...devices['Desktop Chrome'], locale: 'ar-DZ' } },
  ],
})
