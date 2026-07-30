import { test, expect } from '../fixtures/test'

test.describe('Storefront — Favoritos', () => {
  test('muestra estado vacío', async ({ guestPage: page }) => {
    await page.goto('/favorites')
    await expect(page.getByRole('heading', { name: /Tus favoritos/i })).toBeVisible()
    await expect(page.getByText(/A[uú]n no tienes favoritos/i)).toBeVisible()
    await expect(page.getByRole('link', { name: /Ver productos/i })).toBeVisible()
  })

  test('muestra favoritos guardados', async ({ guestPage: page }) => {
    await page.goto('/')
    // Seed favoritos via localStorage
    await page.evaluate(() => {
      localStorage.setItem(
        'tienda-favorites-storage',
        JSON.stringify({
          state: {
            items: [
              {
                id: 'p1', sku: 'TEST-001', name: 'Auriculares Sony WH-1000',
                price_usd: 299, is_published: true,
                favoritedAt: Date.now(),
              },
            ],
          },
        }),
      )
    })
    await page.goto('/favorites')
    await expect(page.getByText('Auriculares Sony WH-1000').first()).toBeVisible()
  })

  test('botón "Limpiar favoritos" elimina todos', async ({ guestPage: page }) => {
    await page.goto('/')
    await page.evaluate(() => {
      localStorage.setItem(
        'tienda-favorites-storage',
        JSON.stringify({
          state: {
            items: [
              { id: 'p1', sku: 'TEST-001', name: 'X', price_usd: 50, favoritedAt: Date.now() },
            ],
          },
        }),
      )
    })
    await page.goto('/favorites')
    await page.getByRole('button', { name: /Limpiar favoritos/i }).click()
    await expect(page.getByText(/A[uú]n no tienes favoritos/i)).toBeVisible()
  })

  test('agrega producto a favoritos desde card', async ({ guestPage: page }) => {
    await page.goto('/')
    const favBtn = page.getByRole('button', { name: /Agregar a favoritos/i }).first()
    await favBtn.click()
    // El botón ahora dice "Quitar de favoritos"
    await expect(page.getByRole('button', { name: /Quitar de favoritos/i }).first()).toBeVisible()
  })
})
