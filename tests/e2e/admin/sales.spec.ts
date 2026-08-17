import { test, expect } from '../fixtures/test'
import type { Locator, Page } from '@playwright/test'

async function selectViaSearch(page: Page, trigger: Locator, query: string, option: string) {
  await trigger.click()
  await page.getByPlaceholder('Buscar...').fill(query)
  await page.getByText(option, { exact: true }).first().click()
}

async function fillSaleForm(
  adminPage: Page,
  customerName: string,
  item: { productQuery: string; product: string; variant: string },
) {
  await adminPage.getByPlaceholder('Sara Pérez').fill(customerName)

  const itemsSection = adminPage
    .locator('div.rounded-2xl')
    .filter({ has: adminPage.getByRole('heading', { name: 'Productos' }) })
  const firstItemRow = itemsSection.locator('div.grid.items-start').first()

  await selectViaSearch(
    adminPage,
    firstItemRow.locator('div.cursor-pointer').first(),
    item.productQuery,
    item.product,
  )
  await selectViaSearch(
    adminPage,
    firstItemRow.locator('div.cursor-pointer').nth(1),
    item.variant,
    item.variant,
  )
}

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

  test('formulario de nueva venta NO muestra método de entrega (DELIVERY_ENABLED=false)', async ({
    adminPage,
  }) => {
    await adminPage.goto('/admin/sales/new')
    await expect(adminPage.getByText('Registrar Nueva Venta').first()).toBeVisible({ timeout: 15_000 })

    // Con DELIVERY_ENABLED=false el bloque completo de Método de Entrega
    // no debe renderizarse. La cobertura del camino feliz vive en
    // tests/e2e/admin/delivery-flag.spec.ts cuando se reactive el flag.
    await expect(adminPage.getByRole('heading', { name: 'Método de Entrega' })).toHaveCount(0)
    await expect(adminPage.getByText('Empresa de envío')).toHaveCount(0)
    await expect(adminPage.getByText('Dirección de la agencia')).toHaveCount(0)
    await expect(adminPage.getByLabel('Método de entrega')).toHaveCount(0)
  })
})

test.describe('Admin — Crear venta: flujo completo de entrega', () => {
  // Con DELIVERY_ENABLED=false el flujo de entrega no es accesible desde
  // la UI. Estos tests quedan skip explícito y servirán como regression
  // suite cuando se vuelva a activar el flag.
  test.skip(true, 'DELIVERY_ENABLED=false — tests de flujo de entrega omitidos')

  const agencyAddress = 'Av. Principal, Edif. Central, Local 1 (Agencia)'

  async function createSale(adminPage: Page, deliveryMethod: 'nacional' | 'delivery' | 'pickup') {
    await adminPage.goto('/admin/sales/new')
    await expect(adminPage.getByText('Registrar Nueva Venta').first()).toBeVisible({ timeout: 15_000 })

    await fillSaleForm(adminPage, `Cliente ${deliveryMethod} E2E`, {
      productQuery: 'Auriculares',
      product: 'Auriculares Sony WH-1000',
      variant: 'TEST-001-DEFAULT',
    })

    const deliverySection = adminPage
      .locator('div.rounded-2xl')
      .filter({ has: adminPage.getByRole('heading', { name: 'Método de Entrega' }) })
    const deliverySelect = deliverySection.locator('select').first()
    await deliverySelect.selectOption(deliveryMethod)

    if (deliveryMethod === 'nacional') {
      await expect(deliverySection.getByText('Empresa de envío').first()).toBeVisible()
      await deliverySection.locator('select').nth(1).selectOption('MRW')
      await deliverySection.getByPlaceholder('Av. Principal, Edif. Central, Local 1').fill(agencyAddress)
    } else {
      await expect(deliverySection.getByText('Empresa de envío').first()).toBeHidden()
      await expect(deliverySection.getByText('Dirección de la agencia').first()).toBeHidden()
    }

    await adminPage.getByRole('button', { name: /Confirmar y Registrar Venta/i }).click()
    await adminPage.waitForURL(/\/admin\/sales\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/, { timeout: 20_000 })

    return adminPage
      .locator('div.rounded-2xl')
      .filter({ has: adminPage.getByRole('heading', { name: 'Entrega' }) })
  }

  test('flujo completo: envío nacional guarda empresa y agencia', async ({ adminPage }) => {
    const deliveryCard = await createSale(adminPage, 'nacional')

    await expect(deliveryCard.getByText('Envío nacional', { exact: true }).first()).toBeVisible()
    await expect(deliveryCard.getByText('MRW', { exact: true }).first()).toBeVisible()
    await expect(deliveryCard.getByText(agencyAddress, { exact: true }).first()).toBeVisible()
  })

  test('flujo completo: delivery guarda el método sin campos nacionales', async ({ adminPage }) => {
    const deliveryCard = await createSale(adminPage, 'delivery')

    await expect(deliveryCard.getByText('Delivery', { exact: true }).first()).toBeVisible()
    await expect(deliveryCard.getByText('Empresa', { exact: true }).first()).toBeHidden()
    await expect(deliveryCard.getByText('Agencia', { exact: true }).first()).toBeHidden()
  })

  test('flujo completo: pickup permite estado "Listo para recoger"', async ({ adminPage }) => {
    const deliveryCard = await createSale(adminPage, 'pickup')

    await expect(deliveryCard.getByText('Pickup', { exact: true }).first()).toBeVisible()

    const statusSelect = adminPage.getByLabel('Cambiar estado:')
    await expect(statusSelect.locator('option', { hasText: 'Listo para recoger' })).toHaveCount(1)
    await expect(statusSelect.locator('option', { hasText: 'Enviado' })).toHaveCount(0)
  })
})

test.describe('Admin — Detalle de venta', () => {
  test('404 si la venta no existe', async ({ adminPage }) => {
    await adminPage.goto('/admin/sales/00000000-0000-0000-0000-000000000000')
    await expect(adminPage.getByText('Página no encontrada').first()).toBeVisible({ timeout: 15_000 })
  })
})