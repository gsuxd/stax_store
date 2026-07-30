import { test, expect } from '../fixtures/test'

test.describe('Admin — Carritos guardados', () => {
  test('carga listado de carritos', async ({ adminPage }) => {
    await adminPage.goto('/admin/saved-carts')
    await expect(adminPage.getByRole('heading', { name: /Carritos/i }).first()).toBeVisible()
  })

  test('muestra tabs/filtros por estado', async ({ adminPage }) => {
    await adminPage.goto('/admin/saved-carts')
    // Busca elementos de filtro por estado
    const content = await adminPage.content()
    expect(content).toMatch(/Pendiente|Attended|Completado/i)
  })
})
