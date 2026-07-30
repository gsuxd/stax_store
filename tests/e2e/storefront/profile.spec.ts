import { test, expect } from '../fixtures/test'
import { CUSTOMER_USER } from '../test-credentials'

test.describe('Storefront — Perfil de cliente', () => {
  test('sin sesión muestra CTA de login', async ({ guestPage: page }) => {
    await page.goto('/profile')
    await expect(page.getByRole('heading', { name: /Inicia sesi[oó]n/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /Iniciar sesi[oó]n/i })).toBeVisible()
  })

  test('admin es redirigido a /admin', async ({ adminPage }) => {
    await adminPage.goto('/profile')
    await expect(adminPage).toHaveURL(/\/admin/)
  })

  test('cliente autenticado ve sus datos', async ({ customerPage }) => {
    await customerPage.goto('/profile')
    await expect(customerPage.getByText(CUSTOMER_USER.email)).toBeVisible()
    await expect(customerPage.getByText('Cliente de Prueba')).toBeVisible()
    await expect(customerPage.getByText(CUSTOMER_USER.dni)).toBeVisible()
  })

  test('muestra acciones de gestionar cuenta', async ({ customerPage }) => {
    await customerPage.goto('/profile')
    await expect(customerPage.getByRole('link', { name: /Actualizar datos/i })).toBeVisible()
    await expect(customerPage.getByRole('link', { name: /Cambiar contraseña/i })).toBeVisible()
    await expect(customerPage.getByRole('link', { name: /Eliminar cuenta/i })).toBeVisible()
  })

  test('muestra accesos directos a pedidos/favoritos/carrito', async ({ customerPage }) => {
    await customerPage.goto('/profile')
    await expect(customerPage.getByRole('link', { name: /Mis pedidos/i }).first()).toBeVisible()
    await expect(customerPage.getByRole('link', { name: /Ver favoritos/i })).toBeVisible()
  })
})

test.describe('Storefront — Editar perfil', () => {
  test('carga formulario de edición', async ({ customerPage }) => {
    await customerPage.goto('/profile/edit')
    await expect(customerPage.getByLabel(/Nombre completo/i)).toBeVisible()
    await expect(customerPage.getByLabel(/Tel[eé]fono/i)).toBeVisible()
    await expect(customerPage.getByLabel(/Direcci[oó]n/i)).toBeVisible()
  })

  test('actualiza datos del perfil', async ({ customerPage }) => {
    await customerPage.goto('/profile/edit')

    // Rellena el formulario
    await customerPage.getByLabel(/Nombre completo/i).click()
    await customerPage.getByLabel(/Nombre completo/i).clear()
    await customerPage.getByLabel(/Nombre completo/i).type('Cliente Actualizado')
    await customerPage.getByLabel(/Tel[eé]fono/i).click()
    await customerPage.getByLabel(/Tel[eé]fono/i).clear()
    await customerPage.getByLabel(/Tel[eé]fono/i).type('+584129999999')

    // Envía el formulario
    await customerPage.getByRole('button', { name: /Guardar|Actualizar/i }).first().click()

    // Espera la redirección y verifica que el nombre actualizado se muestre
    await customerPage.waitForURL(/\/profile/, { timeout: 15_000 })
    await expect(customerPage.locator('text=Cliente Actualizado').first()).toBeVisible()
  })
})
