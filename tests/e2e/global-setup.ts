// Verifica que Supabase y la app estén listos antes de correr los tests.
// 1. Hace ping a Supabase.
// 2. Verifica que el seed ya corrió.
// 3. Si falta el seed, ejecuta `yarn db:seed` automáticamente.

import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { execSync } from 'node:child_process'

// tests/e2e/global-setup.ts → raíz del repo (asumimos estructura estable).
const root = resolve(__dirname, '..', '..')

function loadEnv(path: string) {
  if (!existsSync(path)) return
  const raw = readFileSync(path, 'utf8')
  for (const line of raw.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) process.env[key] = value
  }
}

loadEnv(resolve(root, '.env.test'))

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const SERVICE_KEY = process.env.SUPABASE_SECRET_KEY

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_KEY) {
  throw new Error('Faltan variables de Supabase. Ejecuta `yarn test:e2e:setup`.')
}
if (ANON_KEY.includes('__FILL_ME__') || SERVICE_KEY.includes('__FILL_ME__')) {
  throw new Error(
    'Las claves de Supabase siguen como placeholder. Ejecuta `yarn test:e2e:setup && yarn db:seed`.',
  )
}

async function ensureSeed() {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/health`, {
    headers: { apikey: ANON_KEY ?? '' },
  })
  if (!res.ok && res.status !== 400 && res.status !== 404) {
    throw new Error(`Supabase no responde en ${SUPABASE_URL}: HTTP ${res.status}`)
  }

  // Crear buckets si faltan (idempotente).
  await ensureStorageBuckets(SUPABASE_URL ?? '', SERVICE_KEY ?? '')

  // Siempre corre el seed. Es idempotente: ensureUser actualiza user_metadata,
  // ensureCustomerProfile hace upsert, y el resto retorna early si ya existe.
  // Esto garantiza que los datos de tests (perfiles, metadatos) se reseteen
  // en cada corrida, incluso si hubo modificaciones de tests anteriores.
  console.log('[setup] Ejecutando `yarn db:seed`…')
  try {
    execSync('yarn db:seed', { cwd: root, stdio: 'inherit' })
  } catch {
    throw new Error(
      'El seed falló. Asegúrate de que `supabase start` esté corriendo y vuelve a intentar.',
    )
  }
}

async function ensureStorageBuckets(url: string, serviceKey: string) {
  const buckets = [
    { name: 'brand_logos', public: true, file_size_limit: '5242880', allowed_mime_types: ['image/png', 'image/jpeg', 'image/webp'] },
    { name: 'promotion_banners', public: true, file_size_limit: '10485760', allowed_mime_types: ['image/png', 'image/jpeg', 'image/webp'] },
    { name: 'promotion_cards', public: true, file_size_limit: '10485760', allowed_mime_types: ['image/png', 'image/jpeg', 'image/webp'] },
  ]
  for (const bucket of buckets) {
    try {
      const exists = await fetch(`${url}/storage/v1/bucket/${bucket.name}`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      })
      if (exists.ok) continue
      const created = await fetch(`${url}/storage/v1/bucket`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bucket),
      })
      if (created.ok) console.log(`[setup] Bucket "${bucket.name}" creado.`)
    } catch {
      // Si falla la verificación/creación, los tests de upload fallarán y se verán en logs.
    }
  }
}

export default async function globalSetup() {
  await ensureSeed()
}
