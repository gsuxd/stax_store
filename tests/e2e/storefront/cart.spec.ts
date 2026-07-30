import { test, expect } from '../fixtures/test'

test.describe('Storefront — Carrito', () => {
  test('muestra estado vacío', async ({ guestPage: page }) => {
    await page.goto('/cart')
    await expect(page.getByRole('heading', { name: /Tu carrito esta vacio/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /Seguir comprando/i })).toBeVisible()
  })

  test('muestra items agregados', async ({ guestPage: page }) => {
    // Seed cart via store
    await page.goto('/')
    await page.evaluate(() => {
      const store = JSON.parse(localStorage.getItem('tienda-cart-storage') ?? '{"state":{"items":[]}}')
      store.state.items = [
        {
          id: 'p1',
          sku: 'TEST-001',
          name: 'Auriculares Sony WH-1000',
          price_usd: 299,
          cartLineId: 'p1',
          cartQuantity: 2,
          variantId: null,
          variantSku: null,
          variantName: null,
          variantAttributes: null,
        },
      ]
      localStorage.setItem('tienda-cart-storage', JSON.stringify(store))
    })
    await page.goto('/cart')
    await expect(page.getByText('Auriculares Sony WH-1000').first()).toBeVisible()
    await expect(page.getByText('2 articulos')).toBeVisible()
  })

  test('incrementa cantidad con botón +', async ({ guestPage: page }) => {
    await page.goto('/')
    await page.evaluate(() => {
      const store = JSON.parse(localStorage.getItem('tienda-cart-storage') ?? '{"state":{"items":[]}}')
      store.state.items = [
        {
          id: 'p1', sku: 'TEST-001', name: 'Test', price_usd: 100,
          cartLineId: 'p1', cartQuantity: 1,
          variantId: null, variantSku: null, variantName: null, variantAttributes: null,
        },
      ]
      localStorage.setItem('tienda-cart-storage', JSON.stringify(store))
    })
    await page.goto('/cart')
    await page.locator('button').filter({ has: page.locator('svg.lucide-plus') }).first().click()
    await expect(page.getByText('2 articulos')).toBeVisible()
  })

  test('decrementa cantidad con botón -', async ({ guestPage: page }) => {
    await page.goto('/')
    await page.evaluate(() => {
      const store = JSON.parse(localStorage.getItem('tienda-cart-storage') ?? '{"state":{"items":[]}}')
      store.state.items = [
        {
          id: 'p1', sku: 'TEST-001', name: 'Test', price_usd: 100,
          cartLineId: 'p1', cartQuantity: 3,
          variantId: null, variantSku: null, variantName: null, variantAttributes: null,
        },
      ]
      localStorage.setItem('tienda-cart-storage', JSON.stringify(store))
    })
    await page.goto('/cart')
    await page.locator('button').filter({ has: page.locator('svg.lucide-minus') }).first().click()
    await expect(page.getByText('2 articulos')).toBeVisible()
  })

  test('elimina item del carrito', async ({ guestPage: page }) => {
    await page.goto('/')
    await page.evaluate(() => {
      const store = JSON.parse(localStorage.getItem('tienda-cart-storage') ?? '{"state":{"items":[]}}')
      store.state.items = [
        {
          id: 'p1', sku: 'TEST-001', name: 'Para eliminar', price_usd: 50,
          cartLineId: 'p1', cartQuantity: 1,
          variantId: null, variantSku: null, variantName: null, variantAttributes: null,
        },
      ]
      localStorage.setItem('tienda-cart-storage', JSON.stringify(store))
    })
    await page.goto('/cart')
    await page.getByRole('button', { name: /Eliminar/i }).click()
    await expect(page.getByText(/Tu carrito esta vacio/i)).toBeVisible()
  })

  test('muestra subtotal, IVA y total', async ({ guestPage: page }) => {
    await page.goto('/')
    await page.evaluate(() => {
      const store = JSON.parse(localStorage.getItem('tienda-cart-storage') ?? '{"state":{"items":[]}}')
      store.state.items = [
        {
          id: 'p1', sku: 'TEST-001', name: 'X', price_usd: 100,
          cartLineId: 'p1', cartQuantity: 2,
          variantId: null, variantSku: null, variantName: null, variantAttributes: null,
        },
      ]
      localStorage.setItem('tienda-cart-storage', JSON.stringify(store))
    })
    await page.goto('/cart')
    await expect(page.getByText(/Subtotal/i)).toBeVisible()
    await expect(page.getByText(/IVA \(16%\)/i)).toBeVisible()
    await expect(page.getByText(/Total/i).first()).toBeVisible()
  })

  test('abre modal de checkout al hacer click en "Continuar compra"', async ({ guestPage: page }) => {
    await page.goto('/')
    await page.evaluate(() => {
      const store = JSON.parse(localStorage.getItem('tienda-cart-storage') ?? '{"state":{"items":[]}}')
      store.state.items = [
        {
          id: 'p1', sku: 'TEST-001', name: 'X', price_usd: 100,
          cartLineId: 'p1', cartQuantity: 1,
          variantId: null, variantSku: null, variantName: null, variantAttributes: null,
        },
      ]
      localStorage.setItem('tienda-cart-storage', JSON.stringify(store))
    })
    await page.goto('/cart')
    await page.getByRole('button', { name: /Continuar compra/i }).click()
    await expect(page.getByRole('heading', { name: /Finalizar pedido/i })).toBeVisible()
    await expect(page.getByLabel(/Nombre/i)).toBeVisible()
    await expect(page.getByLabel(/Tel[eé]fono/i)).toBeVisible()
  })

  test('botón "Continuar compra" está deshabilitado con carrito vacío', async ({ guestPage: page }) => {
    await page.goto('/cart')
    const btn = page.getByRole('button', { name: /Continuar compra/i })
    await expect(btn).toBeDisabled()
  })
})
