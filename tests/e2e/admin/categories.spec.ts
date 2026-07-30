import { test, expect } from '../fixtures/test'

test.describe('Admin — Categorías', () => {
  test('carga gestión de categorías', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory/categories')
    await expect(adminPage.getByRole('heading', { name: /Categor/i })).toBeVisible()
  })

  test('muestra categorías existentes', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory/categories')
    await expect(adminPage.getByText('Electrónica').first()).toBeVisible()
    await expect(adminPage.getByText('Audio').first()).toBeVisible()
  })

  test('botón "Nueva Categoría" abre modal', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory/categories')
    await adminPage.getByRole('button', { name: /Nueva Categor/i }).click()
    await expect(adminPage.getByRole('heading', { name: /Categor/i }).nth(1)).toBeVisible()
    await expect(adminPage.getByLabel(/Nombre/i)).toBeVisible()
  })

  test('crea categoría exitosamente', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory/categories')
    await adminPage.getByRole('button', { name: /Nueva Categor/i }).click()

    const uniqueName = `E2E-Cat-${Date.now()}`
    await adminPage.getByLabel(/Nombre/i).fill(uniqueName)
    await adminPage.getByLabel(/Slug/i).fill(uniqueName.toLowerCase().replace(/[^a-z0-9]/g, '-'))

    await adminPage.getByRole('button', { name: /Guardar|Crear/i }).first().click()
    await expect(adminPage.getByText(uniqueName).first()).toBeVisible({ timeout: 15_000 })
  })
})
