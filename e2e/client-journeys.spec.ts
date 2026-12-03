import { expect, test, type Locator } from '@playwright/test'

// These forms are React islands (client:load) hydrating after first paint.
// Pages reached via an immediate goto() (no prior click to absorb the delay)
// can have Playwright's .fill() land before hydration finishes - and
// hydration can reset *earlier* fields even after *later* ones already
// verified correctly, since it's one remount applying to the whole form.
// Retry the whole batch together until every value sticks at once, instead
// of trusting each field in isolation.
async function fillFormHydrated(fields: [Locator, string][]) {
  await expect(async () => {
    for (const [locator, value] of fields) await locator.fill(value)
    for (const [locator, value] of fields) await expect(locator).toHaveValue(value)
  }).toPass({ timeout: 15_000 })
}

// Exercises the anonymous client journeys against the demo seed shop
// (supabase/seed.sql, local stack only - see playwright.config.ts).
test.describe('client journeys', () => {
  test('order with in-store pickup can be placed and tracked', async ({ page }) => {
    await page.goto('/s/phone-store-dz/samsung-galaxy-s23')
    await page.getByRole('button', { name: /ajouter au panier/i }).click()
    await page.getByRole('link', { name: /voir le panier/i }).click()

    await expect(page).toHaveURL(/\/panier$/)
    await page.getByPlaceholder('Nom').fill('Karim Benali')
    await page.getByPlaceholder('Téléphone').fill('0550111222')
    await page.getByRole('button', { name: /confirmer la commande/i }).click()

    await expect(page).toHaveURL(/\/commande\/[^/]+$/)
    await expect(page.getByRole('heading', { name: 'Suivi de commande' })).toBeVisible()
    await expect(page.getByText(/^Statut/)).toContainText('Reçue')
  })

  test('order with delivery shows the delivery fee and wilaya on tracking', async ({ page }) => {
    await page.goto('/s/phone-store-dz/samsung-galaxy-s23')
    await page.getByRole('button', { name: /ajouter au panier/i }).click()
    await page.getByRole('link', { name: /voir le panier/i }).click()

    await page.getByRole('radio', { name: 'Livraison' }).check()
    await page.getByPlaceholder('Nom').fill('Sarah Amrani')
    await page.getByPlaceholder('Téléphone').fill('0660222333')
    await page.getByPlaceholder('Adresse de livraison').fill('12 rue des Frères, Alger')
    await page.getByRole('button', { name: /confirmer la commande/i }).click()

    await expect(page).toHaveURL(/\/commande\/[^/]+$/)
    await expect(page.getByText(/Livraison \(/)).toBeVisible()
  })

  test('trade-in request can be submitted and tracked', async ({ page }) => {
    await page.goto('/s/phone-store-dz/reprise')
    await fillFormHydrated([
      [page.getByLabel('Nom'), 'Yacine Hadj'],
      [page.getByLabel('Téléphone'), '0770444555'],
      [page.getByLabel('Marque'), 'Apple'],
      [page.getByLabel('Modèle'), 'iPhone 11'],
    ])
    await page.getByRole('button', { name: /envoyer ma demande/i }).click()

    const trackingLink = page.getByRole('link', { name: /\/reprise\// })
    await expect(trackingLink).toBeVisible()
    await trackingLink.click()

    await expect(page).toHaveURL(/\/reprise\/[^/]+$/)
    await expect(page.getByRole('heading', { name: 'Suivi de ma reprise' })).toBeVisible()
  })

  test('repair request can be submitted and tracked', async ({ page }) => {
    await page.goto('/s/phone-store-dz/reparation')
    await fillFormHydrated([
      [page.getByLabel('Nom'), 'Nadia Cherif'],
      [page.getByLabel('Téléphone'), '0550666777'],
      [page.getByLabel('Marque'), 'Samsung'],
      [page.getByLabel('Modèle'), 'Galaxy S23'],
      [page.getByLabel('Panne décrite'), "L'écran reste noir après une chute."],
    ])
    await page.getByRole('button', { name: /envoyer ma demande/i }).click()

    const trackingLink = page.getByRole('link', { name: /\/reparation\// })
    await expect(trackingLink).toBeVisible()
    await trackingLink.click()

    await expect(page).toHaveURL(/\/reparation\/[^/]+$/)
    await expect(page.getByRole('heading', { name: 'Suivi de ma réparation' })).toBeVisible()
  })

  test('warranty check reports no match for an unknown IMEI', async ({ page }) => {
    await page.goto('/s/phone-store-dz/garantie')
    const uniqueSuffix = Date.now().toString().slice(-6)
    await fillFormHydrated([
      [page.getByLabel('IMEI ou numéro de série'), `00000000${uniqueSuffix}`],
      [page.getByLabel('Téléphone'), '0550999888'],
    ])
    await page.getByRole('button', { name: /^vérifier$/i }).click()

    await expect(page.getByText('Aucune garantie trouvée pour ces informations.')).toBeVisible()
  })
})
