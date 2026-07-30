// Setup tests que generan storageStates reutilizables para los tests.
// Se ejecuta una vez antes que los demás proyectos (vía `dependencies`).
//
// Output:
// - tests/e2e/.auth/admin.json
// - tests/e2e/.auth/admin-basic.json
// - tests/e2e/.auth/customer.json

import { test as setup, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { existsSync, mkdirSync } from 'node:fs'
import { ADMIN_USER, NON_SUPERADMIN_USER, CUSTOMER_USER } from './test-credentials'

declare global {
  interface Window {
    __supabaseSignIn?: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>
    __SUPABASE_URL__?: string
    __SUPABASE_KEY__?: string
  }
}

const authDir = resolve(process.cwd(), 'tests/e2e/.auth')
if (!existsSync(authDir)) mkdirSync(authDir, { recursive: true })

const ADMIN_PATH = resolve(authDir, 'admin.json')
const ADMIN_BASIC_PATH = resolve(authDir, 'admin-basic.json')
const CUSTOMER_PATH = resolve(authDir, 'customer.json')

async function loginAsAdminViaUI(page: import('@playwright/test').Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Correo electrónico').fill(email)
  await page.getByLabel('Contraseña').fill(password)
  await page.getByRole('button', { name: /entrar al panel/i }).click()
  await page.waitForURL(/\/admin(?!\/login)/, { timeout: 20_000 })
}

setup('login superadmin', async ({ page }) => {
  await loginAsAdminViaUI(page, ADMIN_USER.email, ADMIN_USER.password)
  await page.context().storageState({ path: ADMIN_PATH })
})

setup('login admin (no superadmin)', async ({ page }) => {
  await loginAsAdminViaUI(page, NON_SUPERADMIN_USER.email, NON_SUPERADMIN_USER.password)
  await page.context().storageState({ path: ADMIN_BASIC_PATH })
})

setup('login customer (via API)', async ({ page, context }) => {
  const res = await page.request.post('/api/e2e-login', {
    data: { email: CUSTOMER_USER.email, password: CUSTOMER_USER.password },
  })
  const result = await res.json()
  expect(result.ok, `Customer login failed: ${result.message ?? 'unknown'}`).toBe(true)

  await page.goto('/')
  await page.waitForTimeout(500)
  await context.storageState({ path: CUSTOMER_PATH })
})
