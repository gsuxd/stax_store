#!/usr/bin/env node
// Lee las claves de `supabase status` y las escribe en .env.test.
// Uso: yarn test:e2e:setup
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..', '..')
const envPath = resolve(root, '.env.test')

function parseSupabaseStatus() {
  let raw
  try {
    raw = execSync('supabase status -o env', { cwd: root, encoding: 'utf8' })
  } catch {
    throw new Error(
      'No se pudo ejecutar `supabase status`. ¿Está Supabase corriendo? Ejecuta `supabase start` primero.',
    )
  }

  const map = {}
  for (const line of raw.split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(?:"([^"]*)"|'(.*)')$/)
    if (!m) continue
    const key = m[1]
    const value = m[2] ?? m[3] ?? ''
    map[key] = value
  }

  const required = ['API_URL', 'ANON_KEY']
  for (const key of required) {
    if (!map[key]) {
      throw new Error(`Falta ${key} en la salida de \`supabase status\`.`)
    }
  }

  // Preferir el nuevo formato `sb_secret_*` (Supabase CLI 2.x) si está disponible;
  // si no, caer al JWT legacy SERVICE_ROLE_KEY.
  const secretKey = map.SECRET_KEY || map.SERVICE_ROLE_KEY
  if (!secretKey) {
    throw new Error('Falta SECRET_KEY o SERVICE_ROLE_KEY en `supabase status`.')
  }

  return { API_URL: map.API_URL, ANON_KEY: map.ANON_KEY, SECRET_KEY: secretKey }
}

function updateEnvFile(values) {
  if (!existsSync(envPath)) {
    throw new Error(`No existe ${envPath}. Crea uno manualmente.`)
  }
  const original = readFileSync(envPath, 'utf8')
  const replacements = {
    NEXT_PUBLIC_SUPABASE_URL: values.API_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: values.ANON_KEY,
    SUPABASE_SECRET_KEY: values.SECRET_KEY,
  }

  let updated = original
  for (const [key, value] of Object.entries(replacements)) {
    const re = new RegExp(`^${key}=.*$`, 'm')
    if (!re.test(updated)) {
      updated += `\n${key}=${value}\n`
    } else {
      updated = updated.replace(re, `${key}=${value}`)
    }
  }

  writeFileSync(envPath, updated, 'utf8')
}

function grantDbPrivileges() {
  // Supabase CLI ≥2.x no otorga por defecto los privilegios al rol `service_role`
  // ni a `anon`/`authenticated` sobre tablas existentes tras `db reset`. Los tests
  // necesitan esos GRANT para poder insertar seed data y consultar via REST.
  const sql = `
    GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
    GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
    GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
    GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
  `
  try {
    execSync(`docker exec supabase_db_stax_store psql -U postgres -d postgres -c "${sql.replace(/\n\s+/g, ' ').trim()}"`, {
      cwd: root,
      stdio: 'pipe',
    })
    console.log('  ✓ Privilegios DB aplicados (service_role / anon / authenticated).')
  } catch {
    console.warn('  ⚠ No se pudieron aplicar privilegios vía docker. Si los tests fallan con "permission denied", ejecuta manualmente:')
    console.warn('    docker exec supabase_db_stax_store psql -U postgres -d postgres -c "GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;"')
  }
}

async function ensureStorageBuckets() {
  // Crea buckets que la app espera (logos, banners). Idempotente: si ya existen, retorna.
  const secretKey = process.env.SUPABASE_SECRET_KEY
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!secretKey || !url) return

  const buckets = [
    { name: 'brand_logos', public: true, file_size_limit: '5242880', allowed_mime_types: ['image/png', 'image/jpeg', 'image/webp'] },
    { name: 'promotion_banners', public: true, file_size_limit: '10485760', allowed_mime_types: ['image/png', 'image/jpeg', 'image/webp'] },
    { name: 'promotion_cards', public: true, file_size_limit: '10485760', allowed_mime_types: ['image/png', 'image/jpeg', 'image/webp'] },
  ]

  for (const bucket of buckets) {
    try {
      const res = await fetch(`${url}/storage/v1/bucket/${bucket.name}`, {
        headers: { apikey: secretKey, Authorization: `Bearer ${secretKey}` },
      })
      if (res.ok) continue
      const createRes = await fetch(`${url}/storage/v1/bucket`, {
        method: 'POST',
        headers: {
          apikey: secretKey,
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bucket),
      })
      if (createRes.ok) {
        console.log(`  ✓ Bucket "${bucket.name}" creado.`)
      } else {
        const text = await createRes.text()
        console.warn(`  ⚠ No se pudo crear bucket "${bucket.name}": ${text}`)
      }
    } catch (err) {
      console.warn(`  ⚠ Error creando bucket "${bucket.name}":`, err instanceof Error ? err.message : err)
    }
  }
}

function main() {
  console.log('Leyendo claves de `supabase status`...')
  const values = parseSupabaseStatus()
  updateEnvFile(values)
  grantDbPrivileges()
  await ensureStorageBuckets()
  console.log(`\nListo. Claves escritas en ${envPath}`)
  console.log(`  API_URL:           ${values.API_URL}`)
  console.log(`  ANON_KEY:          ${values.ANON_KEY.slice(0, 12)}…`)
  console.log(`  SECRET_KEY:        ${values.SECRET_KEY.slice(0, 12)}…`)
  console.log('\nSiguiente paso: yarn db:seed && yarn test:e2e')
}

main()
