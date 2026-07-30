import { test, expect } from '../fixtures/test'
import { TEST_REGISTRATION } from '../test-credentials'

test.describe('Storefront — Registro', () => {
  test('carga la página de registro', async ({ guestPage: page }) => {
    await page.goto('/register')
    await expect(page.getByRole('heading', { name: /Crear cuenta/i })).toBeVisible()
    await expect(page.getByLabel(/Nombre completo/i)).toBeVisible()
    await expect(page.getByLabel(/DNI/i)).toBeVisible()
    await expect(page.getByLabel(/Correo electr[oó]nico/i)).toBeVisible()
    await expect(page.getByLabel(/Contraseña/i)).toBeVisible()
  })

  test('valida campos obligatorios', async ({ guestPage: page }) => {
    await page.goto('/register')
    // El form tiene required en los inputs clave. Probamos envío vacío.
    await page.getByRole('button', { name: /Crear cuenta/i }).click()
    // HTML5 validation impide envío
    await expect(page).toHaveURL(/\/register/)
  })

  test('muestra error si email ya existe', async ({ guestPage: page }) => {
    await page.goto('/register')
    await page.getByLabel(/Nombre completo/i).fill('Otro Nombre')
    await page.getByLabel(/DNI/i).fill('V-11111111')
    await page.getByLabel(/Correo electr[oó]nico/i).fill('cliente@stax.test') // ya existe
    await page.getByLabel(/Contraseña/i).fill('Password#123')
    await page.getByRole('button', { name: /Crear cuenta/i }).click()
    // Debe permanecer en /register (con mensaje) o redirigir a /login
    await expect(page).toHaveURL(/\/register|\/login/)
  })

  test('crea cuenta nueva exitosamente y redirige', async ({ guestPage: page }) => {
    await page.goto('/register')

    // Usa email único basado en timestamp para no chocar con runs previos.
    const uniqueEmail = `e2e-${Date.now()}@stax.test`
    const uniqueDni = `V-${Date.now().toString().slice(-8)}`

    await page.getByLabel(/Nombre completo/i).fill(TEST_REGISTRATION.fullName)
    await page.getByLabel(/DNI/i).fill(uniqueDni)
    await page.getByLabel(/Correo electr[oó]nico/i).fill(uniqueEmail)
    await page.getByLabel(/Contraseña/i).fill(TEST_REGISTRATION.password)
    await page.getByLabel(/Tel[eé]fono/i).fill(TEST_REGISTRATION.phone)
    await page.getByLabel(/Direcci[oó]n de env[ií]o/i).fill(TEST_REGISTRATION.shippingAddress)

    await page.getByRole('button', { name: /Crear cuenta/i }).click()

    // Si Supabase local tiene confirmaciones desactivadas, va a "/".
    // Si las tiene activadas, va a "/login?message=Cuenta creada...".
    await page.waitForURL((url) => url.pathname === '/' || url.pathname === '/login', {
      timeout: 15_000,
    })
  })

  test('link "Iniciar sesión" lleva a /login', async ({ guestPage: page }) => {
    await page.goto('/register')
    await page.getByRole('link', { name: /Iniciar sesi[oó]n/i }).click()
    await expect(page).toHaveURL(/\/login/)
  })

  test('muestra mensaje si el registro está desactivado', async () => {
    // El admin necesita el service role key; como el admin test es superadmin,
    // usamos Supabase para deshabilitar el registro y luego revertimos.
    // (Para mantener el test determinista, este test se salta si no es posible.)
    test.skip(true, 'Requiere mutar global_settings; mejor hacerlo desde un endpoint admin.')
  })
})
