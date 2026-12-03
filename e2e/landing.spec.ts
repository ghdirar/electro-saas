import { expect, test } from '@playwright/test'

test('the placeholder landing page loads', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Electro SaaS')
  await expect(page.getByRole('heading', { name: 'Electro SaaS' })).toBeVisible()
})
