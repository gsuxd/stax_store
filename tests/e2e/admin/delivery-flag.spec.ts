import { test, expect } from '../fixtures/test'

/**
 * Verifica que DELIVERY_ENABLED=false oculta toda la UI referente a
 * método de entrega en cada superficie admin / storefront donde podría
 * aparecer.
 *
 * Si en algún momento se cambia el flag a true, estos tests fallan —
 * la regresión se ve al instante en CI.
 */
test.describe('DELIVERY_ENABLED = false — UI oculta', () => {
  test('admin: /admin/sales/new no muestra el bloque Método de Entrega', async ({ adminPage }) => {
    await adminPage.goto('/admin/sales/new')
    await expect(adminPage.getByText('Registrar Nueva Venta').first()).toBeVisible({
      timeout: 15_000,
    })

    await expect(adminPage.getByRole('heading', { name: 'Método de Entrega' })).toHaveCount(0)
    await expect(adminPage.getByText('Empresa de envío')).toHaveCount(0)
    await expect(adminPage.getByText('Dirección de la agencia')).toHaveCount(0)
  })

  test('admin: /admin/sales/new no muestra el select de método de entrega', async ({ adminPage }) => {
    await adminPage.goto('/admin/sales/new')
    await expect(adminPage.getByText('Registrar Nueva Venta').first()).toBeVisible({
      timeout: 15_000,
    })

    // El select que ofrezca las opciones "nacional"/"delivery"/"pickup" no debe
    // existir. Buscamos específicamente la label "Método de entrega" que aparece
    // dentro del bloque de delivery (no debe estar).
    await expect(adminPage.getByLabel('Método de entrega')).toHaveCount(0)
  })

  test('admin: /admin/settings no muestra "Empresas de envío nacional"', async ({ adminPage }) => {
    await adminPage.goto('/admin/settings')
    await expect(adminPage.getByRole('heading', { name: /Configuración/i }).first()).toBeVisible({
      timeout: 15_000,
    })

    await expect(adminPage.getByRole('heading', { name: 'Empresas de envío nacional' })).toHaveCount(0)
    await expect(adminPage.getByPlaceholder('Ej: MRW, Zoom, Domesa...')).toHaveCount(0)
  })

  test('admin: listado de ventas no tiene columna "Entrega"', async ({ adminPage }) => {
    await adminPage.goto('/admin/sales')
    await expect(adminPage.getByRole('heading', { name: /Ventas/i }).first()).toBeVisible({
      timeout: 10_000,
    })

    const table = adminPage.locator('table').first()
    const headers = await table.locator('thead th').allTextContents()
    expect(headers).not.toContain('Entrega')
  })

  test('admin: filtro de status en ventas no incluye "Listo para recoger"', async ({ adminPage }) => {
    await adminPage.goto('/admin/sales')
    await expect(adminPage.getByRole('heading', { name: /Ventas/i }).first()).toBeVisible({
      timeout: 10_000,
    })

    // El filtro de status es el <select> más visible dentro de la página.
    // No podemos asumir cuál es por orden; buscamos en cualquier select que
    // contenga "Todos los estados".
    const filter = adminPage.locator('select').filter({ hasText: 'Todos los estados' }).first()
    await expect(filter).toBeVisible()
    const options = await filter.locator('option').allTextContents()
    expect(options).not.toContain('Listo para recoger')
  })

  test('admin: dropdown de status en detalle de venta no incluye "Listo para recoger"', async ({
    adminPage,
  }) => {
    // Vamos al listado y abrimos la primera venta. Si no hay ventas, saltamos.
    await adminPage.goto('/admin/sales')
    await expect(adminPage.getByRole('heading', { name: /Ventas/i }).first()).toBeVisible({
      timeout: 10_000,
    })

    const firstLink = adminPage.locator('a[href*="/admin/sales/"]').first()
    if ((await firstLink.count()) === 0) {
      test.skip(true, 'No hay ventas en el listado')
      return
    }
    await firstLink.click()
    await adminPage.waitForURL(/\/admin\/sales\/[0-9a-f-]+/, { timeout: 15_000 })

    const statusSelect = adminPage.getByLabel('Cambiar estado:')
    await expect(statusSelect).toBeVisible({ timeout: 10_000 })
    const options = await statusSelect.locator('option').allTextContents()
    expect(options).not.toContain('Listo para recoger')
  })

  test('admin: detalle de venta no muestra sección "Entrega"', async ({ adminPage }) => {
    await adminPage.goto('/admin/sales')
    await expect(adminPage.getByRole('heading', { name: /Ventas/i }).first()).toBeVisible({
      timeout: 10_000,
    })

    const firstLink = adminPage.locator('a[href*="/admin/sales/"]').first()
    if ((await firstLink.count()) === 0) {
      test.skip(true, 'No hay ventas en el listado')
      return
    }
    await firstLink.click()
    await adminPage.waitForURL(/\/admin\/sales\/[0-9a-f-]+/, { timeout: 15_000 })

    await expect(adminPage.getByRole('heading', { name: 'Entrega', exact: true })).toHaveCount(0)
    await expect(adminPage.getByRole('button', { name: /Editar entrega/i })).toHaveCount(0)
  })

  test('storefront: /orders no muestra filtro "Listo para recoger"', async ({ customerPage }) => {
    await customerPage.goto('/orders')
    await expect(customerPage.getByRole('heading', { name: /Mis pedidos|Pedidos/i }).first()).toBeVisible({
      timeout: 15_000,
    })

    // El filtro es el primer <select> con la opción "Todos".
    const filter = customerPage.locator('select').filter({ hasText: 'Todos' }).first()
    if ((await filter.count()) === 0) {
      test.skip(true, 'Filtro de status no presente en /orders')
      return
    }
    const options = await filter.locator('option').allTextContents()
    expect(options).not.toContain('Listo para recoger')
  })

  test('storefront: /profile no muestra método de entrega ni carrier', async ({ customerPage }) => {
    await customerPage.goto('/profile')
    await expect(customerPage.getByRole('heading', { name: /Mi cuenta|Perfil/i }).first()).toBeVisible({
      timeout: 15_000,
    })

    // El campo "Dirección de envío" del customer_profile es independiente
    // del feature de método de entrega y debe seguir visible.
    await expect(customerPage.getByText('Dirección').first()).toBeVisible()

    // Pero ningún elemento del feature de método de entrega debe aparecer.
    await expect(customerPage.getByText(/Método de Entrega/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Listo para recoger/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Empresa de envío/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Dirección de la agencia/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Motorizado/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Tracking/i)).toHaveCount(0)
  })

  test('storefront: /profile/edit no muestra método de entrega', async ({ customerPage }) => {
    await customerPage.goto('/profile/edit')
    await expect(customerPage.getByRole('heading', { name: /Editar perfil|Mi cuenta/i }).first()).toBeVisible({
      timeout: 15_000,
    })

    await expect(customerPage.locator('textarea[name="shipping_address"]')).toBeVisible()

    await expect(customerPage.getByText(/Método de Entrega/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Listo para recoger/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Empresa de envío/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Dirección de la agencia/i)).toHaveCount(0)
  })

  test('storefront: /cart no muestra método de entrega en el checkout', async ({ customerPage }) => {
    await customerPage.goto('/cart')
    // El carrito puede estar vacío; basta con que la página cargue.
    await customerPage.waitForLoadState('networkidle')

    await expect(customerPage.getByText(/Método de Entrega/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Listo para recoger/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Envío nacional/i)).toHaveCount(0)
    await expect(customerPage.locator('select[name="delivery_method"]')).toHaveCount(0)
  })

  test('storefront: /product/[slug] no muestra método de entrega', async ({ customerPage }) => {
    await customerPage.goto('/')
    await expect(customerPage.getByRole('heading', { name: /Lo más vendido/i }).first()).toBeVisible({
      timeout: 15_000,
    })

    // Abre el primer producto desde el home.
    const firstProduct = customerPage.locator('article a').first()
    await firstProduct.click()
    await customerPage.waitForURL(/\/product\//, { timeout: 15_000 })

    await expect(customerPage.getByText(/Método de Entrega/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Listo para recoger/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Empresa de envío/i)).toHaveCount(0)
    await expect(customerPage.getByText(/Dirección de la agencia/i)).toHaveCount(0)
  })
})
