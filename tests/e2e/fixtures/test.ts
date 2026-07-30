/* eslint-disable react-hooks/rules-of-hooks -- Playwright fixtures use `use` as a callback parameter. */
import { test as base, expect, type Page } from '@playwright/test'
import { resolve } from 'node:path'

// __dirname no disponible en ESM; derivamos desde cwd (Playwright corre desde la raíz).
const authDir = resolve(process.cwd(), 'tests/e2e/.auth')

type TestFixtures = {
  /** Página sin sesión. */
  guestPage: Page
  /** Página autenticada como superadmin (storageState pre-hecho). */
  adminPage: Page
  /** Página autenticada como admin (no superadmin). */
  adminNonSuperadminPage: Page
  /** Página autenticada como cliente registrado (storageState pre-hecho). */
  customerPage: Page
}

export const test = base.extend<TestFixtures>({
  guestPage: async ({ browser }, use) => {
    const ctx = await browser.newContext()
    const page = await ctx.newPage()
    await use(page)
    await ctx.close()
  },
  adminPage: async ({ browser }, use) => {
    const ctx = await browser.newContext({ storageState: resolve(authDir, 'admin.json') })
    const page = await ctx.newPage()
    await use(page)
    await ctx.close()
  },
  adminNonSuperadminPage: async ({ browser }, use) => {
    const ctx = await browser.newContext({ storageState: resolve(authDir, 'admin-basic.json') })
    const page = await ctx.newPage()
    await use(page)
    await ctx.close()
  },
  customerPage: async ({ browser }, use) => {
    const ctx = await browser.newContext({ storageState: resolve(authDir, 'customer.json') })
    const page = await ctx.newPage()
    await use(page)
    await ctx.close()
  },
})

export { expect }
