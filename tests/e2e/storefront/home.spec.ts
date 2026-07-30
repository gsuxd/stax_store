import { test, expect } from '../fixtures/test'

test.describe('Storefront — Home', () => {
  test('carga correctamente con todas las secciones', async ({ guestPage: page }) => {
    await page.goto('/')

    await expect(page.getByRole('heading', { name: 'Inicio' })).toBeHidden() // metadata title
    await expect(page.getByRole('heading', { name: /Explorar categorías/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Promociones destacadas/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Lo más vendido/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Marcas destacadas/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Vistos recientemente/i })).toBeVisible()
  })

  test('muestra categorías sembradas', async ({ guestPage: page }) => {
    await page.goto('/')
    await expect(page.getByText('Electrónica', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Audio', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Hogar', { exact: true }).first()).toBeVisible()
  })

  test('muestra banners y cards de promociones', async ({ guestPage: page }) => {
    await page.goto('/')
    await expect(page.getByText('Gran Liquidación')).toBeVisible()
    await expect(page.getByText('Ofertas en Audio')).toBeVisible()
  })

  test('muestra productos publicados', async ({ guestPage: page }) => {
    await page.goto('/')

    await expect(page.getByText('Auriculares Sony WH-1000').first()).toBeVisible()
    await expect(page.getByText('Smart TV Samsung 55"').first()).toBeVisible()
    await expect(page.getByText('Lámpara LED Inteligente').first()).toBeVisible()
    await expect(page.getByText('Mouse Inalámbrico Ergonómico').first()).toBeVisible()
  })

  test('NO muestra productos no publicados', async ({ guestPage: page }) => {
    await page.goto('/')
    await expect(page.getByText('Parlante Bluetooth Portátil')).toHaveCount(0)
  })

  test('navega a categoría al hacer click', async ({ guestPage: page }) => {
    await page.goto('/')
    await page.getByText('Electrónica', { exact: true }).first().click()
    await expect(page).toHaveURL(/\/listing\?category=/)
  })

  test('navega a marca al hacer click', async ({ guestPage: page }) => {
    await page.goto('/')
    await page.getByText('Sony', { exact: true }).first().click()
    await expect(page).toHaveURL(/\/listing\?brand=/)
  })

  test('navbar contiene enlaces principales', async ({ guestPage: page }) => {
    await page.goto('/')
    const navbar = page.locator('header').first()
    await expect(navbar.getByRole('link', { name: /Inicio/i })).toBeVisible()
    await expect(navbar.getByRole('link', { name: /Ofertas/i })).toBeVisible()
  })
})
