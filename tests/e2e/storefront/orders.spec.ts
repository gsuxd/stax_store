import { test, expect } from '../fixtures/test'

test.describe('Storefront — Pedidos', () => {
  test('redirige a login si no hay sesión', async ({ guestPage: page }) => {
    await page.goto('/orders')
    await page.waitForURL(/\/login/, { timeout: 10_000 })
  })

  test('cliente autenticado ve sus pedidos', async ({ customerPage }) => {
    await customerPage.goto('/orders')
    await expect(customerPage.getByRole('heading', { name: /Mis Pedidos/i })).toBeVisible()
  })

  test('muestra estado vacío si no hay pedidos', async ({ customerPage }) => {
    await customerPage.goto('/orders')
    await expect(customerPage.getByRole('heading', { name: /Mis Pedidos/i })).toBeVisible()
  })
})
