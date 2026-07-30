import { test, expect } from '../fixtures/test'
import { CUSTOMER_USER } from '../test-credentials'

test.describe('Admin — Usuarios (solo superadmin)', () => {
  test('solo superadmin ve la página', async ({ adminNonSuperadminPage }) => {
    await adminNonSuperadminPage.goto('/admin/users')
    // El admin no-superadmin es redirigido (a /admin/inventory por default)
    await expect(adminNonSuperadminPage).not.toHaveURL(/\/admin\/users/)
  })

  test('superadmin ve lista de usuarios', async ({ adminPage }) => {
    await adminPage.goto('/admin/users')
    await expect(adminPage.getByRole('heading', { name: /Usuarios/i }).first()).toBeVisible()
  })

  test('muestra usuarios sembrados', async ({ adminPage }) => {
    await adminPage.goto('/admin/users')
    await expect(adminPage.getByText(CUSTOMER_USER.email).first()).toBeVisible()
  })

  test('muestra contador por rol', async ({ adminPage }) => {
    await adminPage.goto('/admin/users')
    const content = await adminPage.content()
    expect(content).toMatch(/Cliente|Admin|Superadmin/i)
  })

  test('filtra por rol desde URL', async ({ adminPage }) => {
    await adminPage.goto('/admin/users?role=customer')
    await expect(adminPage.getByText(CUSTOMER_USER.email).first()).toBeVisible()
  })

  test('busca por nombre', async ({ adminPage }) => {
    await adminPage.goto('/admin/users?name=Cliente')
    await expect(adminPage.getByText(CUSTOMER_USER.email).first()).toBeVisible()
  })
})
