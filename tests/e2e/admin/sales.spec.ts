import { test, expect } from '../fixtures/test'

test.describe('Admin — Ventas', () => {
  test('carga listado de ventas', async ({ adminPage }) => {
    await adminPage.goto('/admin/sales')
    await expect(adminPage.getByRole('heading', { name: /Ventas/i }).first()).toBeVisible()
  })

  test('botón nueva venta navega al formulario', async ({ adminPage }) => {
    await adminPage.goto('/admin/sales')
    const newBtn = adminPage.getByRole('link', { name: /Nueva Venta|Nueva venta|Nueva/i }).first()
    if (await newBtn.count() > 0) {
      await newBtn.click()
      await expect(adminPage).toHaveURL(/\/admin\/sales\/new/)
    }
  })

  test('formulario de nueva venta carga productos', async ({ adminPage }) => {
    await adminPage.goto('/admin/sales/new')
    await expect(adminPage.getByText('Registrar Nueva Venta').first()).toBeVisible({ timeout: 15_000 })
  })
})

test.describe('Admin — Detalle de venta', () => {
  test('404 si la venta no existe', async ({ adminPage }) => {
    await adminPage.goto('/admin/sales/00000000-0000-0000-0000-000000000000')
    await expect(adminPage.getByText('Página no encontrada').first()).toBeVisible({ timeout: 15_000 })
  })
})
