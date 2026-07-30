import { test, expect } from '../fixtures/test'

test.describe('Admin — Configuración del sitio', () => {
  test('solo superadmin puede acceder', async ({ adminNonSuperadminPage }) => {
    await adminNonSuperadminPage.goto('/admin/settings')
    // Redirige si no es superadmin
    await expect(adminNonSuperadminPage).not.toHaveURL(/\/admin\/settings/)
  })

  test('superadmin ve la página', async ({ adminPage }) => {
    await adminPage.goto('/admin/settings')
    await expect(adminPage.getByRole('heading', { name: /Configuraci[oó]n del sitio/i })).toBeVisible()
  })

  test('muestra controles de tasa BCV', async ({ adminPage }) => {
    await adminPage.goto('/admin/settings')
    const content = await adminPage.content()
    expect(content).toMatch(/Tasa BCV|BCV/i)
  })

  test('muestra controles de mantenimiento', async ({ adminPage }) => {
    await adminPage.goto('/admin/settings')
    const content = await adminPage.content()
    expect(content).toMatch(/Mantenimiento|Maintenance/i)
  })

  test('muestra controles de WhatsApp', async ({ adminPage }) => {
    await adminPage.goto('/admin/settings')
    const content = await adminPage.content()
    expect(content).toMatch(/WhatsApp|whatsapp/i)
  })
})
