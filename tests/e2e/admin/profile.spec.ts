import { test, expect } from '../fixtures/test'

test.describe('Admin — Perfil de admin', () => {
  test('carga página de perfil', async ({ adminPage }) => {
    await adminPage.goto('/admin/profile')
    await expect(adminPage.getByRole('heading', { name: /Mi perfil/i })).toBeVisible()
  })

  test('muestra datos del admin actual', async ({ adminPage }) => {
    await adminPage.goto('/admin/profile')
    await expect(adminPage.getByText('superadmin@stax.test').first()).toBeVisible()
  })

  test('muestra badge de Superadmin activo', async ({ adminPage }) => {
    await adminPage.goto('/admin/profile')
    await expect(adminPage.getByText(/Superadmin/i).first()).toBeVisible()
  })

  test('muestra formulario de cambio de contraseña', async ({ adminPage }) => {
    await adminPage.goto('/admin/profile')
    await expect(adminPage.getByLabel(/Nueva contraseña/i)).toBeVisible()
    await expect(adminPage.getByLabel(/Confirmar contraseña/i)).toBeVisible()
  })

  test('muestra gestor de passkeys', async ({ adminPage }) => {
    await adminPage.goto('/admin/profile')
    const content = await adminPage.content()
    expect(content).toMatch(/Passkey/i)
  })

  test('actualiza datos del perfil', async ({ adminPage }) => {
    await adminPage.goto('/admin/profile')
    await adminPage.getByLabel(/Nombre completo/i).fill('Admin Actualizado E2E')
    await adminPage.getByLabel(/DNI/i).fill('V-88888888')
    await adminPage.getByRole('button', { name: /Guardar cambios/i }).click()
    await expect(adminPage.getByText('Datos actualizados correctamente').first()).toBeVisible({ timeout: 15_000 })
  })
})
