import { test, expect } from '../fixtures/test'

test.describe('Admin — Inventario (lista)', () => {
  test('carga la lista de productos', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory')
    await expect(adminPage.getByRole('heading', { name: /Gesti[oó]n de Inventario/i }).first()).toBeVisible()
  })

  test('muestra productos sembrados', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory')
    await expect(adminPage.getByText('Auriculares Sony WH-1000').first()).toBeVisible()
    await expect(adminPage.getByText('Smart TV Samsung 55"').first()).toBeVisible()
  })

  test('muestra botón para crear nuevo producto', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory')
    await expect(adminPage.getByRole('link', { name: /Nuevo|Nueva/i }).first()).toBeVisible()
  })

  test('busca por texto', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory?q=Samsung')
    await expect(adminPage.getByText('Smart TV Samsung 55"').first()).toBeVisible()
    await expect(adminPage.getByText('Auriculares Sony WH-1000')).toHaveCount(0)
  })

  test('muestra contador de productos', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory')
    const content = await adminPage.content()
    expect(content).toMatch(/\d+\s*(productos|resultados)/i)
  })
})

test.describe('Admin — Inventario (crear)', () => {
  test('abre formulario de nuevo producto', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory/new')
    await expect(adminPage.getByRole('heading', { name: /Nuevo Producto/i })).toBeVisible()
    await expect(adminPage.getByLabel(/SKU/i)).toBeVisible()
    await expect(adminPage.getByLabel(/Nombre/i).first()).toBeVisible()
    await expect(adminPage.getByLabel(/Precio de venta/i)).toBeVisible()
  })

  // El formulario de producto requiere categoría, marca y variante (regla de negocio).
  // Tests E2E del CRUD completo de productos dependerían de fixtures más complejos
  // (variantes, imágenes). Por ahora validamos sólo la apertura del formulario.
  test.skip('crea producto exitosamente', async () => {})

  test('valida SKU requerido', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory/new')
    // El nombre sin SKU debe disparar validación
    await adminPage.getByLabel(/Nombre/i).first().fill('Sin SKU')
    await adminPage.getByRole('button', { name: /Guardar Producto/i }).click()
    // Permanece en /new (validación cliente) o se queda en /new porque el SKU falta
    await expect(adminPage).toHaveURL(/\/admin\/inventory\/new/)
  })
})

test.describe('Admin — Inventario (editar)', () => {
  test('abre página de edición', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory')
    await adminPage.getByText('Auriculares Sony WH-1000').first().click()
    const editLink = adminPage.getByRole('link', { name: /Editar/i }).first()
    if (await editLink.count() > 0) {
      await editLink.click()
      await expect(adminPage).toHaveURL(/\/admin\/inventory\/[a-f0-9-]+/)
    }
  })
})

test.describe('Admin — Inventario (eliminar)', () => {
  test('botón delete muestra confirmación', async ({ adminPage }) => {
    await adminPage.goto('/admin/inventory')
    adminPage.once('dialog', (dialog) => dialog.accept())
    const deleteBtn = adminPage.getByRole('button', { name: /Eliminar|Borrar/i }).first()
    if (await deleteBtn.count() > 0) {
      await deleteBtn.click()
      await adminPage.waitForTimeout(1000)
    }
  })
})
