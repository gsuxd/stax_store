import { test, expect } from '../fixtures/test'

test.describe('Storefront — Ofertas', () => {
  test('carga página de ofertas', async ({ guestPage: page }) => {
    await page.goto('/offers')
    await expect(page.getByRole('heading', { name: /Promociones activas/i })).toBeVisible()
  })

  test('muestra contador de ofertas', async ({ guestPage: page }) => {
    await page.goto('/offers')
    await expect(page.getByText(/ofertas activas/i).first()).toBeVisible()
  })

  test('botón "Ver producto/categoría/marca" navega correctamente', async ({ guestPage: page }) => {
    await page.goto('/offers')
    const link = page.getByRole('link', { name: /Ver categor[ií]a|Ver marca|Ver producto/i }).first()
    if (await link.count() > 0) {
      const href = await link.getAttribute('href')
      expect(href).toMatch(/\/(listing|product)/)
    } else {
      // No hay promociones activas; sólo validamos el mensaje vacío.
      await expect(page.getByText(/No hay ofertas activas por ahora/i)).toBeVisible()
    }
  })
})
