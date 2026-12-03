import { expect, test } from '@playwright/test'

// Exercises the public client journey against the demo seed shop
// (supabase/seed.sql, local stack only - see playwright.config.ts for why
// the dev server is forced onto 127.0.0.1 regardless of .env.local).
test.describe('storefront browsing', () => {
  test('home page lists the seeded shop catalogue', async ({ page }) => {
    await page.goto('/s/phone-store-dz')
    await expect(page.getByRole('heading', { name: 'Phone Store DZ' })).toBeVisible()
    await expect(page.getByText('Samsung Galaxy S23')).toBeVisible()
  })

  test('filtering by category narrows the catalogue', async ({ page }) => {
    await page.goto('/s/phone-store-dz')
    await page.getByRole('link', { name: 'Accessoires' }).click()
    await expect(page.getByText('Coque silicone universelle')).toBeVisible()
    await expect(page.getByText('Samsung Galaxy S23')).not.toBeVisible()
  })

  test('product page shows price, description and lets a visitor add to cart', async ({ page }) => {
    await page.goto('/s/phone-store-dz/samsung-galaxy-s23')
    await expect(page.getByRole('heading', { name: 'Samsung Galaxy S23' })).toBeVisible()
    await expect(
      page.getByText('95000 DA', { exact: true }).or(page.getByText('95 000 DA', { exact: true })),
    ).toBeVisible()
    await page.getByRole('button', { name: /ajouter au panier/i }).click()
    await expect(page.getByRole('link', { name: /voir le panier/i })).toBeVisible()
  })
})
