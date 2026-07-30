import { test, expect } from '../fixtures/test'
import { resolve } from 'node:path'

// __dirname no existe en ESM; derivamos desde cwd.
const LOGO_PATH = resolve(process.cwd(), 'tests/e2e/.fixtures/brand-logo.png')

test.describe('Admin — Marcas', () => {
  test('carga gestión de marcas', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory/brands')
    await expect(adminPage.getByRole('heading', { name: /Marcas/i })).toBeVisible()
  })

  test('muestra marcas existentes', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory/brands')
    await expect(adminPage.getByText('Sony').first()).toBeVisible()
    await expect(adminPage.getByText('Samsung').first()).toBeVisible()
  })

  test('botón "Nueva Marca" abre modal', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory/brands')
    await adminPage.getByRole('button', { name: /Nueva Marca/i }).click()
    await expect(adminPage.getByLabel(/Nombre/i)).toBeVisible()
  })

  test('crea marca exitosamente', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory/brands')
    await adminPage.getByRole('button', { name: /Nueva Marca/i }).click()

    const uniqueName = `E2EBrand-${Date.now()}`
    await adminPage.getByLabel(/Nombre/i).fill(uniqueName)
    await adminPage.getByLabel(/Slug/i).fill(uniqueName.toLowerCase())
    await adminPage.locator('input[type="file"]').setInputFiles(LOGO_PATH)

    await adminPage.getByRole('button', { name: /Crear marca/i }).click()
    await expect(adminPage.getByText(uniqueName).first()).toBeVisible({ timeout: 15_000 })
  })
})
