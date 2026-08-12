#!/usr/bin/env node
// Seed determinístico para tests E2E.
// Crea usuarios (superadmin, admin, cliente), categorías, marcas,
// productos, promociones, banners y global_settings sobre Supabase local.
//
// Uso: yarn db:seed   (lee de .env.test)

import { createClient } from '@supabase/supabase-js'
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..', '..')

function loadEnv(path) {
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
  console.error('Faltan variables de Supabase en .env.test. Ejecuta `yarn test:e2e:setup`.')
  process.exit(1)
}

if (
  ANON_KEY.includes('__FILL_ME__') ||
  SERVICE_KEY.includes('__FILL_ME__')
) {
  console.error('Las claves de Supabase en .env.test siguen como placeholder. Ejecuta `yarn test:e2e:setup`.')
  process.exit(1)
}

const SEED = {
  superadmin: {
    email: process.env.SEED_SUPERADMIN_EMAIL,
    password: process.env.SEED_SUPERADMIN_PASSWORD,
    role: 'superadmin',
  },
  admin: {
    email: process.env.SEED_ADMIN_EMAIL,
    password: process.env.SEED_ADMIN_PASSWORD,
    role: 'admin',
  },
  customer: {
    email: process.env.SEED_CUSTOMER_EMAIL,
    password: process.env.SEED_CUSTOMER_PASSWORD,
    dni: process.env.SEED_CUSTOMER_DNI,
    fullName: 'Cliente de Prueba',
    phone: '+584120000000',
    shippingAddress: 'Av. Test, Caracas, Venezuela',
  },
}

const adminClient = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function ensureUser({ email, password, user_metadata = {} }) {
  const { data: list } = await adminClient.auth.admin.listUsers({ perPage: 200 })
  const existing = list?.users?.find((u) => u.email === email)
  if (existing) {
    await adminClient.auth.admin.updateUserById(existing.id, { user_metadata })
    return { id: existing.id, created: false }
  }
  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata,
  })
  if (error) throw new Error(`No se pudo crear ${email}: ${error.message}`)
  return { id: data.user.id, created: true }
}

async function ensureAdminProfile(id, role) {
  const { data: existing } = await adminClient
    .from('admin_profile')
    .select('id')
    .eq('id', id)
    .maybeSingle()
  if (existing) return
  const { error } = await adminClient.from('admin_profile').insert({ id, role })
  if (error && !error.message.includes('duplicate key')) {
    throw new Error(`No se pudo crear admin_profile (${role}): ${error.message}`)
  }
}

async function ensureCustomerProfile(id, fields) {
  const { error } = await adminClient.from('customer_profile').upsert({
    id,
    dni: fields.dni,
    full_name: fields.fullName,
    phone_number: fields.phone,
    shipping_address: fields.shippingAddress,
  })
  if (error) throw new Error(`No se pudo crear customer_profile: ${error.message}`)
}

async function upsertCategory({ name, slug, icon = null, showInNavbar = true }) {
  const { data: existing } = await adminClient
    .from('category')
    .select('id')
    .eq('slug', slug)
    .maybeSingle()
  if (existing) return existing.id
  const { data, error } = await adminClient
    .from('category')
    .insert({ name, slug, icon_class: icon, show_in_navbar: showInNavbar, is_active: true, navbar_index: 0 })
    .select('id')
    .single()
  if (error) throw new Error(`No se pudo crear categoría ${name}: ${error.message}`)
  return data.id
}

async function upsertBrand({ name, slug, primaryColor = '#0047AB', showInStorefront = true }) {
  const { data: existing } = await adminClient
    .from('brand')
    .select('id')
    .eq('slug', slug)
    .maybeSingle()
  if (existing) return existing.id
  const { data, error } = await adminClient
    .from('brand')
    .insert({ name, slug, primary_color: primaryColor, show_in_storefront: showInStorefront, is_active: true })
    .select('id')
    .single()
  if (error) throw new Error(`No se pudo crear marca ${name}: ${error.message}`)
  return data.id
}

async function upsertProduct({ sku, slug, name, description, price, categoryId, brandId = null, cost = 0, imageUrl = null, isPublished = true, stock = 10 }) {
  const { data: existing } = await adminClient
    .from('product')
    .select('id')
    .eq('sku', sku)
    .maybeSingle()
  if (existing) {
    if (brandId) {
      await adminClient.from('product').update({ brand_id: brandId }).eq('id', existing.id)
    }
    await ensureVariantForProduct(existing.id, sku, stock)
    return { id: existing.id, created: false }
  }
  const { data, error } = await adminClient
    .from('product')
    .insert({
      sku,
      slug,
      name,
      description,
      price_usd: price,
      cost_usd: cost,
      image_url: imageUrl,
      is_published: isPublished,
      brand_id: brandId,
    })
    .select('id')
    .single()
  if (error) throw new Error(`No se pudo crear producto ${name}: ${error.message}`)

  await adminClient.from('product_category').insert({
    product_id: data.id,
    category_id: categoryId,
  })

  await adminClient.from('inventory').insert({
    product_id: data.id,
    current_stock: stock,
    min_threshold: 5,
  })

  await ensureVariantForProduct(data.id, sku, stock)

  return { id: data.id, created: true }
}

async function ensureVariantForProduct(productId, sku, stock) {
  const variantSku = `${sku}-DEFAULT`
  const { data: existingVariant } = await adminClient
    .from('product_variant')
    .select('id')
    .eq('product_id', productId)
    .maybeSingle()
  if (existingVariant) return
  const { error } = await adminClient.from('product_variant').insert({
    product_id: productId,
    name: 'Default',
    sku: variantSku,
    stock,
    price_adjustment: 0,
  })
  if (error && !error.message.includes('duplicate key')) {
    throw new Error(`No se pudo crear variant para ${sku}: ${error.message}`)
  }
}

async function upsertPromotionBanner({ title, subtitle, imageUrl, linkUrl = null, discountBadge = null, isActive = true }) {
  const { data: existing } = await adminClient
    .from('promotion_banners')
    .select('id')
    .eq('title', title)
    .maybeSingle()
  if (existing) return existing.id
  const { data, error } = await adminClient
    .from('promotion_banners')
    .insert({ title, subtitle, image_url: imageUrl, link_url: linkUrl, discount_badge: discountBadge, is_active: isActive })
    .select('id')
    .single()
  if (error) throw new Error(`No se pudo crear banner ${title}: ${error.message}`)
  return data.id
}

async function upsertPromotionCard({ title, subtitle, imageUrl, type, linkUrl = null, discountBadge = null, chipText = null, chipIconClass = null }) {
  const { data: existing } = await adminClient
    .from('promotion_cards')
    .select('id')
    .eq('title', title)
    .maybeSingle()
  if (existing) return existing.id
  const { data, error } = await adminClient
    .from('promotion_cards')
    .insert({ title, subtitle, image_url: imageUrl, type, link_url: linkUrl, discount_badge: discountBadge, chip_text: chipText, chip_icon_class: chipIconClass, is_active: true })
    .select('id')
    .single()
  if (error) throw new Error(`No se pudo crear card ${title}: ${error.message}`)
  return data.id
}

async function ensureGlobalSettings({ bcvRate = 36.5, whatsapp = '584120000000', registrationOpen = true, maintenance = false } = {}) {
  const { data: existing } = await adminClient
    .from('global_settings')
    .select('id')
    .eq('id', 1)
    .maybeSingle()
  if (existing) {
    await adminClient
      .from('global_settings')
      .update({
        current_bcv_rate: bcvRate,
        whatsapp_number: whatsapp,
        registration_open: registrationOpen,
        maintenance_mode: maintenance,
        national_shipping_companies: ['MRW', 'Zoom', 'Domesa'],
      })
      .eq('id', 1)
    return
  }
  const { error } = await adminClient.from('global_settings').insert({
    id: 1,
    current_bcv_rate: bcvRate,
    whatsapp_number: whatsapp,
    registration_open: registrationOpen,
    maintenance_mode: maintenance,
    national_shipping_companies: ['MRW', 'Zoom', 'Domesa'],
  })
  if (error) throw new Error(`No se pudo inicializar global_settings: ${error.message}`)
}

async function deleteStaleTestUsers() {
  const { data: list } = await adminClient.auth.admin.listUsers({ perPage: 200 })
  const stale = (list?.users ?? []).filter((u) => u.email?.startsWith('e2e-'))
  for (const u of stale) {
    await adminClient.auth.admin.deleteUser(u.id)
  }
  if (stale.length > 0) console.log(`  ✓ eliminados ${stale.length} usuarios e2e-* obsoletos`)
}

async function main() {
  console.log(`▶ Seed contra ${SUPABASE_URL}`)

  // 1. global_settings
  await ensureGlobalSettings()
  console.log('  ✓ global_settings')

  // 2. Limpiar usuarios obsoletos de tests anteriores (e2e-*)
  await deleteStaleTestUsers()

  // 3. Usuarios
  const superadmin = await ensureUser({
    email: SEED.superadmin.email,
    password: SEED.superadmin.password,
    user_metadata: { full_name: 'Super Admin Test' },
  })
  await ensureAdminProfile(superadmin.id, SEED.superadmin.role)
  console.log(`  ✓ superadmin ${superadmin.id}`)

  const admin = await ensureUser({
    email: SEED.admin.email,
    password: SEED.admin.password,
    user_metadata: { full_name: 'Admin Test' },
  })
  await ensureAdminProfile(admin.id, SEED.admin.role)
  console.log(`  ✓ admin ${admin.id}`)

  const customer = await ensureUser({
    email: SEED.customer.email,
    password: SEED.customer.password,
    user_metadata: {
      full_name: SEED.customer.fullName,
      dni: SEED.customer.dni,
    },
  })
  await ensureCustomerProfile(customer.id, SEED.customer)
  console.log(`  ✓ customer ${customer.id}`)

  // 3. Categorías
  const catElectronics = await upsertCategory({ name: 'Electrónica', slug: 'electronica', icon: 'ri:cpu-line' })
  const catAudio = await upsertCategory({ name: 'Audio', slug: 'audio', icon: 'ri:headphone-line' })
  const catHogar = await upsertCategory({ name: 'Hogar', slug: 'hogar', icon: 'ri:home-line' })
  console.log('  ✓ categorías (3)')

  // 4. Marcas
  const brandSony = await upsertBrand({ name: 'Sony', slug: 'sony', primaryColor: '#000000' })
  const brandSamsung = await upsertBrand({ name: 'Samsung', slug: 'samsung', primaryColor: '#1428a0' })
  const brandGeneric = await upsertBrand({ name: 'Genérica', slug: 'generica', primaryColor: '#6b7280' })
  console.log('  ✓ marcas (3)')

  // 5. Productos
  const products = [
    { sku: 'TEST-001', slug: 'auriculares-sony-wh1000', name: 'Auriculares Sony WH-1000', description: 'Audífonos inalámbricos con cancelación de ruido', price: 299, categoryId: catAudio, brandId: brandSony, cost: 150, stock: 25 },
    { sku: 'TEST-002', slug: 'tv-samsung-55', name: 'Smart TV Samsung 55"', description: 'Televisor 4K UHD con HDR', price: 799, categoryId: catElectronics, brandId: brandSamsung, cost: 500, stock: 12 },
    { sku: 'TEST-003', slug: 'lampara-led', name: 'Lámpara LED Inteligente', description: 'Lámpara RGB con control WiFi', price: 49, categoryId: catHogar, brandId: brandGeneric, cost: 18, stock: 100 },
    { sku: 'TEST-004', slug: 'cargador-usb-c', name: 'Cargador USB-C 65W', description: 'Cargador rápido GaN', price: 35, categoryId: catElectronics, brandId: brandGeneric, cost: 12, stock: 0 },
    { sku: 'TEST-005', slug: 'mouse-inalambrico', name: 'Mouse Inalámbrico Ergonómico', description: 'Mouse Bluetooth con batería recargable', price: 45, categoryId: catElectronics, brandId: brandGeneric, cost: 15, stock: 50 },
    { sku: 'TEST-006', slug: 'parlante-bluetooth', name: 'Parlante Bluetooth Portátil', description: 'Parlante resistente al agua', price: 79, categoryId: catAudio, brandId: brandSony, cost: 30, stock: 30, isPublished: false },
  ]
  for (const p of products) {
    await upsertProduct(p)
  }
  console.log(`  ✓ productos (${products.length})`)

  // 6. Banners y cards de promoción
  await upsertPromotionBanner({
    title: 'Gran Liquidación',
    subtitle: 'Hasta 50% en productos seleccionados',
    imageUrl: 'https://placehold.co/1200x500/0047ab/ffffff?text=Liquidacion',
    discountBadge: '-50%',
    linkUrl: '/listing',
  })
  await upsertPromotionCard({
    title: 'Ofertas en Audio',
    subtitle: 'Los mejores precios',
    imageUrl: 'https://placehold.co/600x400/1428a0/ffffff?text=Audio',
    type: 'category',
    discountBadge: '-30%',
    chipText: 'Audio',
    chipIconClass: 'ri:headphone-line',
    linkUrl: '/listing?category=' + catAudio,
  })
  console.log('  ✓ promociones (banner + card)')

  console.log('\n✔ Seed completado.')
  console.log(`  superadmin: ${SEED.superadmin.email} / ${SEED.superadmin.password}`)
  console.log(`  admin:      ${SEED.admin.email} / ${SEED.admin.password}`)
  console.log(`  customer:   ${SEED.customer.email} / ${SEED.customer.password}`)
}

main().catch((err) => {
  console.error('\n✘ Seed falló:', err.message)
  process.exit(1)
})
