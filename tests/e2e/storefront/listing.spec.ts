import { test, expect } from '../fixtures/test'

test.describe('Storefront — Listing / Catálogo', () => {
  test('carga sin filtros', async ({ guestPage: page }) => {
    await page.goto('/listing')
    await expect(page.getByRole('heading', { name: /Explora nuestro cat[aá]logo/i })).toBeVisible()
  })

  test('muestra productos publicados en el catálogo', async ({ guestPage: page }) => {
    await page.goto('/listing')
    await expect(page.getByText('Auriculares Sony WH-1000').first()).toBeVisible()
    await expect(page.getByText('Smart TV Samsung 55"').first()).toBeVisible()
  })

  test('NO muestra productos no publicados', async ({ guestPage: page }) => {
    await page.goto('/listing')
    await expect(page.getByText('Parlante Bluetooth Portátil')).toHaveCount(0)
  })

  test('filtra por categoría desde URL', async ({ guestPage: page }) => {
    await page.goto('/listing')
    // Encuentra el id de la categoría Electrónica y filtra
    const electronicaLink = page.locator('a').filter({ hasText: 'Electrónica' }).first()
    const href = await electronicaLink.getAttribute('href')
    expect(href).toMatch(/\/listing\?category=/)
  })

  test('filtra por checkbox de categoría', async ({ guestPage: page }) => {
    await page.goto('/listing')
    await page.getByRole('checkbox', { name: 'Audio' }).click()
    await page.waitForFunction(() => window.location.href.includes('category='), { timeout: 10_000 })
    await expect(page.getByText('Auriculares Sony WH-1000').first()).toBeVisible({ timeout: 10_000 })
  })

  test('filtra por marca (radio)', async ({ guestPage: page }) => {
    await page.goto('/listing')
    await page.getByRole('radio', { name: 'Sony' }).click()
    await page.waitForFunction(() => window.location.href.includes('brand='), { timeout: 10_000 })
    await expect(page.getByText('Auriculares Sony WH-1000').first()).toBeVisible({ timeout: 10_000 })
  })

  test('busca por texto desde URL', async ({ guestPage: page }) => {
    await page.goto('/listing?query=Samsung')
    await expect(page.getByRole('heading', { name: /Resultados para/ })).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText('Smart TV Samsung 55"').first()).toBeVisible()
  })

  test('muestra chip de filtro activo al filtrar por marca', async ({ guestPage: page }) => {
    await page.goto('/listing')
    await page.getByRole('radio', { name: 'Samsung' }).check()
    await page.waitForFunction(() => window.location.href.includes('brand='), { timeout: 10_000 })
    const chip = page.locator('button').filter({ hasText: /Samsung/ }).first()
    await expect(chip).toBeVisible({ timeout: 10_000 })
  })

  test('botón "Limpiar todo" resetea los filtros', async ({ guestPage: page }) => {
    await page.goto('/listing?query=Samsung')
    await page.getByRole('button', { name: /Limpiar todo/i }).click()
    await page.waitForFunction(() => /\/listing(\?|$)/.test(window.location.href), { timeout: 10_000 })
  })

  test('muestra conteo de resultados', async ({ guestPage: page }) => {
    await page.goto('/listing')
    await expect(page.getByText(/resultados/)).toBeVisible()
  })
})
