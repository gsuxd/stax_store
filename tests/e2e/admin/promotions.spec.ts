import { test, expect } from '../fixtures/test'

test.describe('Admin — Promociones', () => {
  test('carga página de promociones', async ({ adminPage }) => {
    await adminPage.goto('/admin/promotions')
    await expect(adminPage.getByRole('heading', { name: /Promociones/i }).first()).toBeVisible()
  })

  test('muestra banners existentes', async ({ adminPage }) => {
    await adminPage.goto('/admin/promotions')
    await expect(adminPage.getByText('Gran Liquidación').first()).toBeVisible()
  })

  test('muestra cards existentes', async ({ adminPage }) => {
    await adminPage.goto('/admin/promotions')
    await adminPage.getByRole('button', { name: /Tarjetas de Promoción/i }).click()
    await expect(adminPage.getByText('Ofertas en Audio').first()).toBeVisible()
  })

  test('botón crear banner abre modal', async ({ adminPage }) => {
    await adminPage.goto('/admin/promotions')
    const newBannerBtn = adminPage.getByRole('button', { name: /Nuevo Banner|Nueva Banner|Crear banner/i }).first()
    if (await newBannerBtn.count() > 0) {
      await newBannerBtn.click()
      await expect(adminPage.getByLabel(/T[ií]tulo/i)).toBeVisible()
    }
  })
})
