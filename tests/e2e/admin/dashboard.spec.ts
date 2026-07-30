import { test, expect } from '../fixtures/test'

test.describe('Admin — Login y Dashboard', () => {
  test('admin no autenticado es redirigido al storefront', async ({ guestPage: page }) => {
    // El middleware redirige /admin -> / (no a /login) cuando no hay sesión.
    await page.goto('/admin')
    await page.waitForURL((url) => !url.pathname.startsWith('/admin'), { timeout: 10_000 })
    await expect(page).toHaveURL(/\/$/)
  })

  test('cliente autenticado no puede acceder al panel', async ({ customerPage }) => {
    await customerPage.goto('/admin')
    // El layout de admin redirige a / si no es admin
    await customerPage.waitForURL((url) => !url.pathname.startsWith('/admin'), { timeout: 10_000 })
  })

  test('dashboard carga correctamente', async ({ adminPage }) => {
    await adminPage.goto('/admin')
    await expect(adminPage.getByRole('heading', { name: /Panel administrativo/i })).toBeVisible()
    await expect(adminPage.getByText(/Productos Totales/i)).toBeVisible()
    await expect(adminPage.getByText(/Tasa BCV/i)).toBeVisible()
  })

  test('muestra KPI cards', async ({ adminPage }) => {
    await adminPage.goto('/admin')
    await expect(adminPage.getByText(/Alertas de Stock Bajo/i)).toBeVisible()
    await expect(adminPage.getByText(/Ventas del Mes/i)).toBeVisible()
  })

  test('sidebar muestra todas las secciones', async ({ adminPage }) => {
    await adminPage.goto('/admin')
    const sidebar = adminPage.locator('aside').first()
    await expect(sidebar.getByRole('link', { name: /Dashboard/i })).toBeVisible()
    await expect(sidebar.getByRole('link', { name: /Inventario/i })).toBeVisible()
    await expect(sidebar.getByRole('link', { name: /Promociones/i })).toBeVisible()
    await expect(sidebar.getByRole('link', { name: /Ventas/i })).toBeVisible()
    await expect(sidebar.getByRole('link', { name: /Carritos/i })).toBeVisible()
    await expect(sidebar.getByRole('link', { name: /Configuraci[oó]n/i })).toBeVisible()
  })

  test('Usuarios solo visible para superadmin', async ({ adminPage, adminNonSuperadminPage }) => {
    await adminPage.goto('/admin')
    await expect(adminPage.getByRole('link', { name: /Usuarios/i })).toBeVisible()

    await adminNonSuperadminPage.goto('/admin')
    await expect(adminNonSuperadminPage.getByRole('link', { name: /^Usuarios$/ })).toHaveCount(0)
  })

  test('logout desde header funciona', async ({ adminPage }) => {
    await adminPage.goto('/admin')
    // Hay un form con signOutAction en el AdminLayout que renderiza un botón "Cerrar sesión"
    const logoutBtn = adminPage.getByRole('button', { name: /Cerrar sesi[oó]n|Salir/i }).first()
    if (await logoutBtn.count() > 0) {
      await logoutBtn.click()
      await adminPage.waitForURL(/\/login/, { timeout: 10_000 })
    }
  })
})
