import { defineConfig, devices } from '@playwright/test'
import { resolve, join } from 'node:path'

const PORT = Number(process.env.PORT ?? 3100)
const BASE_URL = `http://127.0.0.1:${PORT}`

// __dirname no está disponible en ESM, así que derivamos desde process.cwd()
// (Playwright ejecuta desde la raíz del proyecto).
const authDir = resolve(process.cwd(), 'tests/e2e/.auth')

export const AUTH_STATES = {
  admin: join(authDir, 'admin.json'),
  adminBasic: join(authDir, 'admin-basic.json'),
  customer: join(authDir, 'customer.json'),
}

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './tests/e2e/.results',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // workers=1 evita race conditions en datos sembrados (productos, categorías, perfil admin).
  // Para paralelizar más, habría que aislar datos por test (DB por worker).
  workers: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? 'github' : [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  globalSetup: './tests/e2e/global-setup.ts',
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: 'setup',
      testMatch: /auth-setup\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'chromium',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `yarn build:test && yarn start:test`,
    url: BASE_URL,
    timeout: 300_000,
    reuseExistingServer: !process.env.CI,
    stdout: 'pipe',
    stderr: 'pipe',
  },
})
