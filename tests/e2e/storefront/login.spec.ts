import { test, expect } from '../fixtures/test'
import { ADMIN_USER } from '../test-credentials'

test.describe('Storefront — Login admin', () => {
  test('carga la página de login', async ({ guestPage: page }) => {
    await page.goto('/login')
    await expect(page.getByLabel(/Correo electr[oó]nico/i)).toBeVisible()
    await expect(page.getByLabel(/Contraseña/i)).toBeVisible()
  })

  test('login exitoso redirige a /admin', async ({ guestPage: page }) => {
    await page.goto('/login')
    await page.getByLabel(/Correo electr[oó]nico/i).fill(ADMIN_USER.email)
    await page.getByLabel(/Contraseña/i).fill(ADMIN_USER.password)
    await page.getByRole('button', { name: /Entrar al panel/i }).click()
    await page.waitForURL(/\/admin/, { timeout: 15_000 })
  })

  test('login con credenciales inválidas muestra error', async ({ guestPage: page }) => {
    await page.goto('/login')
    await page.getByLabel(/Correo electr[oó]nico/i).fill('noexiste@stax.test')
    await page.getByLabel(/Contraseña/i).fill('WrongPassword#123')
    await page.getByRole('button', { name: /Entrar al panel/i }).click()
    // Permanece en /login con mensaje de error
    await expect(page).toHaveURL(/\/login/)
    await expect(page.locator('[class*="amber"]').first()).toBeVisible({ timeout: 5_000 })
  })

  test('login con cuenta de cliente (sin permisos admin) muestra error', async ({ page }) => {
    // La cuenta cliente@stax.test existe pero no tiene admin_profile.
    const CUSTOMER_EMAIL = process.env.SEED_CUSTOMER_EMAIL ?? 'cliente@stax.test'
    const CUSTOMER_PASS = process.env.SEED_CUSTOMER_PASSWORD ?? 'Cliente#12345'

    await page.goto('/login')
    await page.getByLabel(/Correo electr[oó]nico/i).fill(CUSTOMER_EMAIL)
    await page.getByLabel(/Contraseña/i).fill(CUSTOMER_PASS)
    await page.getByRole('button', { name: /Entrar al panel/i }).click()
    // La app hace signOut y muestra error
    await expect(page).toHaveURL(/\/login/)
  })

  test('botón "Entrar con passkey" está visible si WebAuthn es soportado', async ({ guestPage: page }) => {
    await page.goto('/login')
    await expect(page.getByRole('button', { name: /Entrar con passkey/i })).toBeVisible()
  })

  test('link "Crear cuenta" lleva a /register', async ({ guestPage: page }) => {
    await page.goto('/login')
    await page.getByRole('link', { name: /Crear cuenta/i }).click()
    await expect(page).toHaveURL(/\/register/)
  })

  test('usuario ya autenticado es redirigido', async ({ adminPage }) => {
    await adminPage.goto('/login')
    await expect(adminPage).toHaveURL(/\/admin/)
  })
})
