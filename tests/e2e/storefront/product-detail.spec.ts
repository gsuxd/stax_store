import { test, expect } from '../fixtures/test'

test.describe('Storefront — Detalle de producto', () => {
  test('carga producto publicado', async ({ guestPage: page }) => {
    await page.goto('/product/auriculares-sony-wh1000')
    await expect(page.getByRole('heading', { name: 'Auriculares Sony WH-1000' })).toBeVisible()
    await expect(page.getByText('TEST-001')).toBeVisible()
  })

  test('muestra precio del producto', async ({ guestPage: page }) => {
    await page.goto('/product/auriculares-sony-wh1000')
    await expect(page.getByText('$299', { exact: false }).first()).toBeVisible()
  })

  test('muestra marca y breadcrumb', async ({ guestPage: page }) => {
    await page.goto('/product/auriculares-sony-wh1000')
    const breadcrumb = page.locator('nav').last()
    await expect(breadcrumb.getByRole('link', { name: 'Inicio' })).toBeVisible()
    await expect(breadcrumb.getByRole('link', { name: 'Sony' })).toBeVisible()
    await expect(breadcrumb.getByText('Auriculares Sony WH-1000')).toBeVisible()
  })

  test('muestra sección "También te puede gustar"', async ({ guestPage: page }) => {
    await page.goto('/product/auriculares-sony-wh1000')
    await expect(page.getByRole('heading', { name: /También te puede gustar/i })).toBeVisible()
  })

  test('muestra botón "Agregar al carrito"', async ({ guestPage: page }) => {
    await page.goto('/product/auriculares-sony-wh1000')
    await expect(page.getByRole('button', { name: /Agregar al carrito/i }).first()).toBeVisible()
  })

  test('muestra botón "Comprar ahora"', async ({ guestPage: page }) => {
    await page.goto('/product/auriculares-sony-wh1000')
    await expect(page.getByRole('button', { name: /Comprar ahora/i })).toBeVisible()
  })

  test('muestra botón de favoritos', async ({ guestPage: page }) => {
    await page.goto('/product/auriculares-sony-wh1000')
    const favBtn = page.getByRole('button', { name: /Agregar a favoritos|Quitar de favoritos/i }).first()
    await expect(favBtn).toBeVisible()
  })

  test('agrega producto al carrito y abre modal', async ({ guestPage: page }) => {
    await page.goto('/product/auriculares-sony-wh1000')
    await page.getByRole('button', { name: /Agregar al carrito/i }).first().click()
    // Modal "Agregar al carrito"
    await expect(page.getByRole('heading', { name: 'Agregar al carrito' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Agregar al carrito' }).last()).toBeVisible()
  })

  test('producto inexistente devuelve 404', async ({ guestPage: page }) => {
    await page.goto('/product/no-existe-este-producto')
    await expect(page.getByText('Página no encontrada').first()).toBeVisible({ timeout: 15_000 })
  })

  test('producto no publicado no es accesible', async ({ guestPage: page }) => {
    await page.goto('/product/parlante-bluetooth')
    await expect(page.getByText('Página no encontrada').first()).toBeVisible({ timeout: 15_000 })
  })
})
