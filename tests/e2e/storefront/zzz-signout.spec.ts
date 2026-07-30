import { test, expect } from '../fixtures/test'
import { CUSTOMER_USER } from '../test-credentials'

test.describe('Storefront — Cierre de sesión', () => {
  test('botón cerrar sesión funciona', async ({ customerPage }) => {
    await customerPage.goto('/profile')
    await customerPage.getByRole('button', { name: /Cerrar sesi[oó]n/i }).click()
    await customerPage.waitForURL(/\/login/, { timeout: 10_000 })
  })
})
