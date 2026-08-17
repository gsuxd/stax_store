"use server"

import { revalidatePath, revalidateTag } from 'next/cache'
import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { createServiceClient, toPublicStorageUrl } from '@/lib/supabase/server'
import { logger, throwLogged } from '@/lib/logger'
import type { Database } from '@/types/database.types'
import { requireL2AuthServer } from './l2-auth'
import { deleteSavedCart } from './cart'
import {
  productInputSchema,
  brandInputSchema,
  categoryInputSchema,
  deleteBrandSchema,
  deleteCategorySchema,
  saleInputSchema,
  saleDeliverySchema,
} from './schema/admin-mutations.schema'

type SaleStatus = Database['public']['Enums']['sale_status']
type ServiceClient = SupabaseClient<Database>

/**
 * Helper P0-6: restaura stock para una venta decrementada. Lee cada item,
 * hace un único UPDATE por variante sumando las cantidades (en vez del
 * read-then-write con race del código original).
 */
async function restoreStockFromSale(service: ServiceClient, saleId: string): Promise<void> {
  const { data: items, error: itemsError } = await service
    .from('sale_item')
    .select('variant_id, quantity')
    .eq('sale_id', saleId)

  if (itemsError) {
    throwLogged('restoreStockFromSale', 'No se pudieron obtener los ítems', itemsError, {
      saleId,
    })
  }

  const grouped = new Map<string, number>()
  for (const item of items ?? []) {
    if (!item.variant_id) continue
    grouped.set(item.variant_id, (grouped.get(item.variant_id) ?? 0) + item.quantity)
  }

  await Promise.all(
    [...grouped.entries()].map(([variantId, qty]) =>
      service.rpc('restore_variant_stock' as never, {
        p_variant_id: variantId,
        p_qty: qty,
      } as never),
    ),
  )
}

function randomPassword(): string {
  return crypto.randomUUID() + crypto.randomUUID()
}

async function findAuthUserIdByEmail(
  service: ServiceClient,
  email: string,
): Promise<string | null> {
  const normalized = email.toLowerCase()
  const perPage = 200
  for (let page = 1; ; page++) {
    const result = await service.auth.admin.listUsers({ page, perPage })
    if (result.error) return null
    const users = result.data?.users ?? []
    if (users.length === 0) return null
    const match = users.find((u) => u.email?.toLowerCase() === normalized)
    if (match) return match.id
    if (users.length < perPage) return null
  }
}

async function ensureCustomerProfileId(
  service: ServiceClient,
  parsed: {
    customer_name: string
    customer_email?: string | null
    customer_phone?: string | null
    shipping_address?: string | null
  },
): Promise<string | null> {
  const phone = parsed.customer_phone?.trim() || null
  const email = parsed.customer_email?.trim() || null

  if (!phone && !email) return null

  // 1. Cliente existente por teléfono (camino más común para clientes que vuelven)
  if (phone) {
    const { data } = await service
      .from('customer_profile')
      .select('id')
      .eq('phone_number', phone)
      .maybeSingle()
    if (data?.id) return data.id
  }

  // 2. Si tenemos email, intentamos reutilizar el auth.users existente
  let authUserId: string | null = null
  if (email) {
    authUserId = await findAuthUserIdByEmail(service, email)
  }

  // 3. Si no hay usuario de auth, creamos uno con email real o sintético
  if (!authUserId) {
    const sanitizedPhone = phone ? phone.replace(/[^\d+]/g, '') : ''
    const syntheticEmail = `walkin+${sanitizedPhone || crypto.randomUUID()}@stax.local`
    const authEmail = email || syntheticEmail

    const { data, error } = await service.auth.admin.createUser({
      email: authEmail,
      password: randomPassword(),
      email_confirm: true,
      phone: phone ?? undefined,
      user_metadata: {
        full_name: parsed.customer_name,
        source: 'walkin_sale',
      },
    })

    if (error || !data?.user) {
      throwLogged('ensureCustomerProfileId', 'No se pudo crear el usuario del cliente', error, {
        email: authEmail,
      })
    }
    authUserId = data.user.id
  }

  // 4. Insert del perfil vinculado al usuario de auth (solo si no existe, para
  //    no pisar datos de un cliente recurrente que entró por email)
  const { data: existingProfile } = await service
    .from('customer_profile')
    .select('id')
    .eq('id', authUserId)
    .maybeSingle()

  if (existingProfile?.id) return existingProfile.id

  // `dni` queda null hasta que el cliente lo complete; el tipo generado lo marca
  // como string hasta regenerar database.types, así que casteamos solo ese campo.
  const { data: profile, error: profileError } = await service
    .from('customer_profile')
    .insert({
      id: authUserId,
      full_name: parsed.customer_name,
      phone_number: phone,
      shipping_address: parsed.shipping_address?.trim() || null,
      dni: null as unknown as string,
    })
    .select('id')
    .single()

  if (profileError || !profile) {
    // 1.11: rollback del auth.users que acabamos de crear para no dejar
    // cuentas huérfanas si falla el insert del perfil.
    if (authUserId && parsed.customer_email) {
      await service.auth.admin
        .deleteUser(authUserId)
        .catch((delErr) => {
          logger.error(
            'ensureCustomerProfileId',
            'No se pudo revertir auth.admin.createUser',
            {
              authUserId,
              error: delErr instanceof Error ? delErr.message : String(delErr),
            },
          )
        })
    }
    throwLogged('ensureCustomerProfileId', 'No se pudo crear el perfil del cliente', profileError, {
      authUserId,
    })
  }

  return profile.id
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

function buildUploadedFileName(prefix: string, file: File, index = 0) {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
  const safePrefix = slugify(prefix)
  const randomSuffix = Math.random().toString(36).slice(2, 10)
  return `${safePrefix}/${Date.now()}-${index + 1}-${randomSuffix}.${extension}`
}

async function uploadFileToBucket(bucket: string, file: File, fileName: string) {
  const service = createServiceClient()
  const { error } = await service.storage.from(bucket).upload(fileName, file, { upsert: false })

  if (error) {
    throwLogged('uploadFileToBucket', `No se pudo subir el archivo al bucket ${bucket}`, error, {
      fileName,
    })
  }

  const { data } = service.storage.from(bucket).getPublicUrl(fileName)
  return toPublicStorageUrl(data.publicUrl)
}

function revalidateInventoryViews() {
  revalidatePath('/admin/inventory')
  revalidatePath('/admin/inventory/new')
  revalidatePath('/admin/inventory/[id]', 'page')
  revalidatePath('/admin/sales/new')
  revalidatePath('/admin')
  revalidatePath('/product/[slug]', 'page')
  revalidateTag('category-cards', 'max')
  // El dashboard cachea getDashboardData() con tag "dashboard".
  // Invalidarlo fuerza a recalcular KPIs (totalProducts, lowStockCount, etc.)
  revalidateTag('dashboard', 'max')
}

/**
 * Invalida la caché del dashboard cuando una venta cambia los KPIs
 * (monthlyRevenue, monthlyNetProfit, gráficos de volumen, etc.).
 * El path /admin se invalida por revalidateInventoryViews pero el dashboard
 * también se cachea por tag, así que hay que invalidar el tag explícitamente.
 */
function revalidateDashboard() {
  revalidateTag('dashboard', 'max')
}

function revalidateCatalogViews() {
  revalidatePath('/admin/inventory')
  revalidatePath('/admin/inventory/categories')
  revalidatePath('/admin/inventory/brands')
  revalidatePath('/admin/promotions')
  revalidatePath('/admin/sales/new')
  revalidatePath('/')
  revalidatePath('/listing')
  revalidatePath('/offers')
  revalidatePath('/product/[slug]', 'page')
  revalidateTag('category-cards', 'max')
}

export async function saveProduct(input: z.infer<typeof productInputSchema>) {
  await requireL2AuthServer()
  const parseResult = productInputSchema.safeParse(input)
  if (!parseResult.success) {
    logger.warn('saveProduct', 'Input inválido', { issues: parseResult.error.issues })
    throw new Error('Los datos del producto son inválidos. Revisa el formulario.')
  }
  const parsed = parseResult.data
  const service = createServiceClient()

  const uploadedUrls: string[] = []
  for (const [index, file] of parsed.newFiles.entries()) {
    if (!(file instanceof File)) {
      logger.error('saveProduct', 'Archivo de imagen inválido', { index, slug: parsed.slug })
      throw new Error('El archivo de imagen del producto no es válido.')
    }

    const fileName = buildUploadedFileName(`products/${parsed.slug}`, file, index)
    const { error } = await service.storage.from('products').upload(fileName, file, { upsert: false })

    if (error) {
      throwLogged('saveProduct', 'No se pudo subir una imagen del producto', error, {
        slug: parsed.slug,
        fileName: fileName,
      })
    }

    const { data } = service.storage.from('products').getPublicUrl(fileName)
    uploadedUrls.push(toPublicStorageUrl(data.publicUrl))
  }

  const finalImages = [...parsed.existingImages, ...uploadedUrls]
  if (finalImages.length === 0) {
    logger.warn('saveProduct', 'Sin imágenes', { slug: parsed.slug })
    throw new Error('Debes seleccionar al menos una imagen para el producto.')
  }

  const productData = {
    name: parsed.name,
    sku: parsed.sku,
    description: parsed.description,
    price_usd: parsed.price_usd,
    cost_usd: parsed.cost_usd ?? 0,
    brand_id: parsed.brand_id,
    slug: parsed.slug,
    image_url: finalImages[0],
    specifications: parsed.specifications ?? {},
  }

  const isEdit = Boolean(parsed.id)
  let productId = parsed.id ?? ''

  if (isEdit) {
    const { error: updateError } = await service.from('product').update(productData).eq('id', productId)
    if (updateError) {
      throwLogged('saveProduct', 'No se pudo actualizar el producto', updateError, {
        productId,
        slug: parsed.slug,
      })
    }

    const { error: categoryDelError } = await service
      .from('product_category')
      .delete()
      .eq('product_id', productId)
    if (categoryDelError) {
      throwLogged(
        'saveProduct',
        'No se pudieron limpiar las categorías del producto',
        categoryDelError,
        { productId },
      )
    }

    // Preservamos los ids de las variantes existentes para no romper las
    // referencias de sale_item.variant_id (FK sin ON DELETE). Solo borramos
    // las que el admin removió explícitamente del formulario.
    const { data: existingVariants, error: variantsFetchError } = await service
      .from('product_variant')
      .select('id')
      .eq('product_id', productId)

    if (variantsFetchError) {
      throwLogged(
        'saveProduct',
        'No se pudieron consultar las variantes existentes',
        variantsFetchError,
        { productId },
      )
    }

    const incomingVariantIds = new Set(
      parsed.variants.map((variant) => variant.id).filter((id): id is string => Boolean(id)),
    )
    const removedVariantIds = (existingVariants ?? [])
      .map((variant) => variant.id)
      .filter((id) => !incomingVariantIds.has(id))

    if (removedVariantIds.length > 0) {
      const { error: variantDelError } = await service
        .from('product_variant')
        .delete()
        .in('id', removedVariantIds)

      if (variantDelError) {
        throwLogged(
          'saveProduct',
          'No se pudieron eliminar las variantes removidas (puede que tengan ventas asociadas)',
          variantDelError,
          { productId, removedVariantIds },
        )
      }
    }

    const { error: imageDelError } = await service
      .from('product_image')
      .delete()
      .eq('product_id', productId)
    if (imageDelError) {
      throwLogged(
        'saveProduct',
        'No se pudieron limpiar las imágenes del producto',
        imageDelError,
        { productId },
      )
    }
  } else {
    const { data: insertedProduct, error: insertError } = await service
      .from('product')
      .insert(productData)
      .select('id')
      .single()

    if (insertError || !insertedProduct) {
      throwLogged('saveProduct', 'No se pudo crear el producto', insertError, {
        slug: parsed.slug,
      })
    }

    productId = insertedProduct.id
  }

  const productCategoryRows = parsed.categories.map((categoryId) => ({
    product_id: productId,
    category_id: categoryId,
  }))

  const { error: categoryError } = await service.from('product_category').insert(productCategoryRows)
  if (categoryError) {
    throwLogged('saveProduct', 'No se pudo guardar la relación de categorías', categoryError, {
      productId,
    })
  }

  const variantRows = parsed.variants.map((variant) => ({
    product_id: productId,
    name: variant.name,
    sku: variant.sku,
    attributes: Object.keys(variant.attributes || {}).length > 0 ? variant.attributes : {},
    stock: variant.stock,
    price_adjustment: variant.price_adjustment,
    cost_usd: variant.cost_usd ?? 0,
    ...(variant.id ? { id: variant.id } : {}),
  }))

  // Upsert por id: las variantes existentes (con id) se actualizan en sitio
  // preservando el id (y por tanto las referencias en sale_item); las nuevas
  // (sin id) se insertan con el DEFAULT gen_random_uuid(). Esto evita el patrón
  // destructivo delete-then-insert que rompía variantes con ventas asociadas.
  //
  // `defaultToNull: false` envía `Prefer: missing=default` a PostgREST para que
  // las columnas ausentes del body (id de variantes nuevas) usen su DEFAULT en
  // lugar de NULL — sin esto el upsert rompe el NOT NULL de id al crear
  // variantes nuevas (Supabase JS omite `undefined` del body pero sigue
  // listando la key en ?columns=).
  const { error: variantError } = await service
    .from('product_variant')
    .upsert(variantRows, { onConflict: 'id', defaultToNull: false })

  if (variantError) {
    throwLogged('saveProduct', 'No se pudo guardar las variantes', variantError, {
      productId,
      count: variantRows.length,
    })
  }

  const imageRows = finalImages.map((url, index) => ({
    product_id: productId,
    image_url: url,
    display_order: index,
  }))

  const { error: imageError } = await service.from('product_image').insert(imageRows)
  if (imageError) {
    throwLogged('saveProduct', 'No se pudo guardar las imágenes', imageError, {
      productId,
    })
  }

  logger.info('saveProduct', isEdit ? 'Producto actualizado' : 'Producto creado', {
    productId,
    slug: parsed.slug,
    images: finalImages.length,
    variants: variantRows.length,
  })
  revalidateInventoryViews()
  return { id: productId }
}

export async function updateProductVariantStock(variantId: string, stock: number) {
  await requireL2AuthServer()
  const service = createServiceClient()
  const { error } = await service.from('product_variant').update({ stock }).eq('id', variantId)

  if (error) {
    throwLogged('updateProductVariantStock', 'No se pudo actualizar el stock', error, {
      variantId,
      stock,
    })
  }

  logger.info('updateProductVariantStock', 'Stock actualizado', { variantId, stock })
  revalidateInventoryViews()
}

export async function deleteProduct(productId: string) {
  await requireL2AuthServer()
  const service = createServiceClient()

  // 1.10: capturamos el error de cada paso para no tragar FK violations
  // (sale_item.variant_id) que pueden bloquear el delete.
  const deletes = [
    service
      .from('product_image')
      .delete()
      .eq('product_id', productId)
      .then((r) => ({ table: 'product_image', error: r.error as unknown })),
    service
      .from('product_variant')
      .delete()
      .eq('product_id', productId)
      .then((r) => ({ table: 'product_variant', error: r.error as unknown })),
    service
      .from('product_category')
      .delete()
      .eq('product_id', productId)
      .then((r) => ({ table: 'product_category', error: r.error as unknown })),
  ]

  const results = await Promise.all(deletes)
  for (const result of results) {
    if (result.error) {
      throwLogged('deleteProduct', `No se pudieron limpiar las relaciones ${result.table}`, result.error, {
        productId,
      })
    }
  }

  const { error } = await service.from('product').delete().eq('id', productId)

  if (error) {
    throwLogged('deleteProduct', 'No se pudo eliminar el producto', error, { productId })
  }

  logger.info('deleteProduct', 'Producto eliminado', { productId })
  revalidateInventoryViews()
}

export async function upsertBrand(input: z.infer<typeof brandInputSchema>) {
  await requireL2AuthServer()
  const parseResult = brandInputSchema.safeParse(input)
  if (!parseResult.success) {
    logger.warn('upsertBrand', 'Input inválido', { issues: parseResult.error.issues })
    throw new Error('Los datos de la marca son inválidos.')
  }
  const parsed = parseResult.data
  const service = createServiceClient()

  let logoUrl = parsed.logoUrl ?? null
  if (parsed.logoFile) {
    if (!(parsed.logoFile instanceof File)) {
      logger.error('upsertBrand', 'Logo inválido', { brandId: parsed.id })
      throw new Error('El logo seleccionado no es válido.')
    }

    const fileName = buildUploadedFileName('brand_logos', parsed.logoFile)
    logoUrl = await uploadFileToBucket('brand_logos', parsed.logoFile, fileName)
  }

  const brandData = {
    name: parsed.name,
    slug: parsed.slug,
    primary_color: parsed.primary_color,
    is_active: parsed.is_active,
    show_in_storefront: parsed.show_in_storefront,
    logo_url: logoUrl,
  }

  if (parsed.id) {
    const { error } = await service.from('brand').update(brandData).eq('id', parsed.id)
    if (error) {
      throwLogged('upsertBrand', 'No se pudo actualizar la marca', error, {
        brandId: parsed.id,
      })
    }

    logger.info('upsertBrand', 'Marca actualizada', { brandId: parsed.id, slug: parsed.slug })
    revalidateCatalogViews()
    return { id: parsed.id, name: parsed.name }
  }

  const { data: createdBrand, error } = await service
    .from('brand')
    .insert(brandData)
    .select('id, name')
    .single()

  if (error || !createdBrand) {
    throwLogged('upsertBrand', 'No se pudo crear la marca', error, { slug: parsed.slug })
  }

  logger.info('upsertBrand', 'Marca creada', { brandId: createdBrand!.id, slug: parsed.slug })
  revalidateCatalogViews()
  return createdBrand
}

/**
 * Elimina una marca y resuelve los productos asociados según `mode`:
 *   - 'delete_products': borra los productos y sus filas hijas (image, variant, category)
 *   - 'reassign': mueve los productos a `reassignToBrandId`
 * En cualquier caso, la marca se elimina al final. Reasignar antes de borrar es
 * seguro: si FK de product.brand_id → brand.id fuera restrictiva, el reorder
 * previo evita la violación.
 */
export async function deleteBrand(input: z.infer<typeof deleteBrandSchema>) {
  await requireL2AuthServer()
  const parseResult = deleteBrandSchema.safeParse(input)
  if (!parseResult.success) {
    logger.warn('deleteBrand', 'Input inválido', { issues: parseResult.error.issues })
    throw new Error(parseResult.error.issues[0]?.message ?? 'Datos de eliminación inválidos.')
  }
  const parsed = parseResult.data
  const service = createServiceClient()

  const { data: products, error: productsError } = await service
    .from('product')
    .select('id')
    .eq('brand_id', parsed.brandId)

  if (productsError) {
    throwLogged('deleteBrand', 'No se pudieron listar los productos de la marca', productsError, {
      brandId: parsed.brandId,
    })
  }
  const productIds = (products ?? []).map((p) => p.id)

  if (parsed.mode === 'delete_products' && productIds.length > 0) {
    const cleanups = [
      service
        .from('product_image')
        .delete()
        .in('product_id', productIds)
        .then((r) => ({ table: 'product_image', error: r.error as unknown })),
      service
        .from('product_variant')
        .delete()
        .in('product_id', productIds)
        .then((r) => ({ table: 'product_variant', error: r.error as unknown })),
      service
        .from('product_category')
        .delete()
        .in('product_id', productIds)
        .then((r) => ({ table: 'product_category', error: r.error as unknown })),
    ]
    const results = await Promise.all(cleanups)
    for (const result of results) {
      if (result.error) {
        throwLogged(
          'deleteBrand',
          `No se pudieron limpiar las relaciones ${result.table}`,
          result.error,
          { brandId: parsed.brandId, productCount: productIds.length },
        )
      }
    }

    const { error: productsDeleteError } = await service.from('product').delete().in('id', productIds)
    if (productsDeleteError) {
      throwLogged('deleteBrand', 'No se pudieron eliminar los productos', productsDeleteError, {
        brandId: parsed.brandId,
        productCount: productIds.length,
      })
    }
  } else if (parsed.mode === 'reassign') {
    const { error: reassignError } = await service
      .from('product')
      .update({ brand_id: parsed.reassignToBrandId })
      .eq('brand_id', parsed.brandId)

    if (reassignError) {
      throwLogged('deleteBrand', 'No se pudieron reasignar los productos', reassignError, {
        brandId: parsed.brandId,
        reassignTo: parsed.reassignToBrandId,
      })
    }
  }

  const { error: brandDeleteError } = await service.from('brand').delete().eq('id', parsed.brandId)
  if (brandDeleteError) {
    throwLogged('deleteBrand', 'No se pudo eliminar la marca', brandDeleteError, {
      brandId: parsed.brandId,
    })
  }

  logger.info('deleteBrand', 'Marca eliminada', {
    brandId: parsed.brandId,
    mode: parsed.mode,
    reassignTo: parsed.reassignToBrandId,
    productCount: productIds.length,
  })
  revalidateCatalogViews()
}

export async function upsertCategory(input: z.infer<typeof categoryInputSchema>) {
  await requireL2AuthServer()
  const parseResult = categoryInputSchema.safeParse(input)
  if (!parseResult.success) {
    logger.warn('upsertCategory', 'Input inválido', { issues: parseResult.error.issues })
    throw new Error('Los datos de la categoría son inválidos.')
  }
  const parsed = parseResult.data
  const service = createServiceClient()

  const categoryData = {
    name: parsed.name,
    slug: parsed.slug,
    is_active: parsed.is_active,
    icon_class: parsed.icon_class || null,
    show_in_navbar: parsed.show_in_navbar,
    navbar_index: parsed.navbar_index,
  }

  if (parsed.id) {
    const { error } = await service.from('category').update(categoryData).eq('id', parsed.id)
    if (error) {
      throwLogged('upsertCategory', 'No se pudo actualizar la categoria', error, {
        categoryId: parsed.id,
      })
    }

    logger.info('upsertCategory', 'Categoria actualizada', { categoryId: parsed.id, slug: parsed.slug })
    revalidateCatalogViews()
    return { id: parsed.id, name: parsed.name }
  }

  const { data: createdCategory, error } = await service
    .from('category')
    .insert(categoryData)
    .select('id, name')
    .single()

  if (error || !createdCategory) {
    throwLogged('upsertCategory', 'No se pudo crear la categoria', error, { slug: parsed.slug })
  }

  logger.info('upsertCategory', 'Categoria creada', { categoryId: createdCategory!.id, slug: parsed.slug })
  revalidateCatalogViews()
  return createdCategory
}

export async function deleteCategory(input: z.infer<typeof deleteCategorySchema>) {
  await requireL2AuthServer()
  const parseResult = deleteCategorySchema.safeParse(input)
  if (!parseResult.success) {
    logger.warn('deleteCategory', 'Input inválido', { issues: parseResult.error.issues })
    throw new Error(parseResult.error.issues[0]?.message ?? 'Datos de eliminación inválidos.')
  }
  const parsed = parseResult.data
  const service = createServiceClient()

  // Identifica productos que quedarían huérfanos (única categoría = esta).
  // Si la categoría es solo una de varias para un producto, la cascade del FK
  // se encarga y no necesitamos intervenir.
  const { data: productsInCategory, error: listError } = await service
    .from('product_category')
    .select('product_id')
    .eq('category_id', parsed.categoryId)

  if (listError) {
    throwLogged('deleteCategory', 'No se pudieron listar los productos de la categoria', listError, {
      categoryId: parsed.categoryId,
    })
  }
  const candidateIds = (productsInCategory ?? []).map((p) => p.product_id)

  let orphanIds: string[] = []
  if (candidateIds.length > 0) {
    const { data: allRows, error: countError } = await service
      .from('product_category')
      .select('product_id')
      .in('product_id', candidateIds)

    if (countError) {
      throwLogged('deleteCategory', 'No se pudieron contar las categorias por producto', countError, {
        categoryId: parsed.categoryId,
      })
    }
    const counts = new Map<string, number>()
    for (const row of allRows ?? []) {
      counts.set(row.product_id, (counts.get(row.product_id) ?? 0) + 1)
    }
    orphanIds = candidateIds.filter((id) => counts.get(id) === 1)
  }

  if (orphanIds.length > 0 && parsed.mode === 'reassign') {
    const newJunctions = orphanIds.map((product_id) => ({
      product_id,
      category_id: parsed.reassignToCategoryId as string,
    }))
    const { error: insertError } = await service.from('product_category').insert(newJunctions)
    if (insertError) {
      throwLogged(
        'deleteCategory',
        'No se pudieron reasignar los productos a la nueva categoria',
        insertError,
        { categoryId: parsed.categoryId, reassignTo: parsed.reassignToCategoryId, orphanCount: orphanIds.length },
      )
    }
  } else if (orphanIds.length > 0 && parsed.mode === 'delete_products') {
    const cleanups = [
      service
        .from('product_image')
        .delete()
        .in('product_id', orphanIds)
        .then((r) => ({ table: 'product_image', error: r.error as unknown })),
      service
        .from('product_variant')
        .delete()
        .in('product_id', orphanIds)
        .then((r) => ({ table: 'product_variant', error: r.error as unknown })),
      service
        .from('product_category')
        .delete()
        .in('product_id', orphanIds)
        .then((r) => ({ table: 'product_category', error: r.error as unknown })),
    ]
    const results = await Promise.all(cleanups)
    for (const result of results) {
      if (result.error) {
        throwLogged(
          'deleteCategory',
          `No se pudieron limpiar las relaciones ${result.table}`,
          result.error,
          { categoryId: parsed.categoryId, orphanCount: orphanIds.length },
        )
      }
    }
    const { error: productsDeleteError } = await service.from('product').delete().in('id', orphanIds)
    if (productsDeleteError) {
      throwLogged('deleteCategory', 'No se pudieron eliminar los productos huerfanos', productsDeleteError, {
        categoryId: parsed.categoryId,
        orphanCount: orphanIds.length,
      })
    }
  }

  // Borra la categoria; la cascade del FK limpia las junctions restantes
  // (productos que tenian varias categorias, ya no estaran en esta).
  const { error: categoryDeleteError } = await service.from('category').delete().eq('id', parsed.categoryId)
  if (categoryDeleteError) {
    throwLogged('deleteCategory', 'No se pudo eliminar la categoria', categoryDeleteError, {
      categoryId: parsed.categoryId,
    })
  }

  logger.info('deleteCategory', 'Categoria eliminada', {
    categoryId: parsed.categoryId,
    mode: parsed.mode,
    reassignTo: parsed.reassignToCategoryId,
    orphanCount: orphanIds.length,
  })
  revalidateCatalogViews()
}

/**
 * Solo lectura: cuenta cuántos productos están en una categoría y cuántos
 * de ellos la tienen como única categoría (huérfanos potenciales). Lo usa
 * DeleteCategoryModal para decidir si muestra las opciones de reasignación.
 */
export async function getCategoryDeleteImpact(categoryId: string) {
  await requireL2AuthServer()
  const service = createServiceClient()

  const { data: productsInCategory, error: listError } = await service
    .from('product_category')
    .select('product_id')
    .eq('category_id', categoryId)

  if (listError) {
    throwLogged('getCategoryDeleteImpact', 'No se pudieron listar los productos', listError, { categoryId })
  }
  const candidateIds = (productsInCategory ?? []).map((p) => p.product_id)

  if (candidateIds.length === 0) {
    return { totalProductCount: 0, orphanProductCount: 0 }
  }

  const { data: allRows, error: countError } = await service
    .from('product_category')
    .select('product_id')
    .in('product_id', candidateIds)

  if (countError) {
    throwLogged('getCategoryDeleteImpact', 'No se pudieron contar las categorias por producto', countError, {
      categoryId,
    })
  }

  const counts = new Map<string, number>()
  for (const row of allRows ?? []) {
    counts.set(row.product_id, (counts.get(row.product_id) ?? 0) + 1)
  }
  const orphanProductCount = candidateIds.filter((id) => counts.get(id) === 1).length

  return { totalProductCount: candidateIds.length, orphanProductCount }
}

export async function createSale(input: z.infer<typeof saleInputSchema>) {
  await requireL2AuthServer()
  const parseResult = saleInputSchema.safeParse(input)
  if (!parseResult.success) {
    logger.warn('createSale', 'Input inválido', { issues: parseResult.error.issues })
    throw new Error('Los datos de la venta son inválidos. Revisa el formulario.')
  }
  const parsed = parseResult.data
  const service = createServiceClient()

  // 1.9: si el cliente pasó una promotion_id, validamos que esté activa y
  // dentro del rango de fechas. Si no, rechazamos con mensaje claro.
  // (El validation verifica y luego se usa el discount del cliente — la
  // promoción solo se valida para fechas y active; el cálculo del descuento
  // sigue siendo responsabilidad del cliente hasta que se implemente la
  // recálculo server-side.)
  if (parsed.promotion_id) {
    const { data: promo, error: promoError } = await service
      .from('promotion')
      .select('id, is_active, start_date, end_date, discount_type, discount_value')
      .eq('id', parsed.promotion_id)
      .maybeSingle()

    if (promoError) {
      throwLogged('createSale', 'No se pudo consultar la promoción', promoError, {
        promotionId: parsed.promotion_id,
      })
    }
    if (!promo || !promo.is_active) {
      throw new Error('La promoción seleccionada no está activa.')
    }
    const now = new Date()
    if (promo.start_date && new Date(promo.start_date) > now) {
      throw new Error('La promoción aún no ha comenzado.')
    }
    if (promo.end_date && new Date(promo.end_date) < now) {
      throw new Error('La promoción ya ha finalizado.')
    }
  }

  const customerProfileId = await ensureCustomerProfileId(service, parsed)

  // 1.6: re-leer precios de variants para no confiar en `unit_price` enviado
  // por el cliente (que podría venir manipulado desde el carrito guardado).
  const variantIds = parsed.items
    .map((item) => item.variant_id)
    .filter((id): id is string => Boolean(id))
  const { data: variants, error: variantsError } = variantIds.length
    ? await service
        .from('product_variant')
        .select('id, product_id, price_adjustment, product:product(price_usd)')
        .in('id', variantIds)
    : { data: [] as Array<{ id: string; product_id: string; price_adjustment: number | null; product: { price_usd: number } | null }>, error: null }

  if (variantsError) {
    throwLogged('createSale', 'No se pudieron verificar los precios de las variantes', variantsError, {
      variantIds,
    })
  }

  const priceByVariant = new Map<
    string,
    { productPrice: number; variantAdjustment: number }
  >()
  for (const v of variants ?? []) {
    priceByVariant.set(v.id, {
      productPrice: Number((v.product as { price_usd: number } | null)?.price_usd ?? 0),
      variantAdjustment: Number(v.price_adjustment ?? 0),
    })
  }

  // Calculamos el subtotal y los unit_prices a partir de la DB. Si difiere
  // del carrito, registramos warning pero usamos el precio server-side (más
  // seguro que aceptar el del cliente).
  let subtotalUsd = 0
  const itemsWithServerPrice = parsed.items.map((item) => {
    const price = priceByVariant.get(item.variant_id)
    const serverUnitPrice = price
      ? Math.round((price.productPrice + price.variantAdjustment) * 100) / 100
      : Number(item.unit_price)

    if (price && Math.abs(serverUnitPrice - Number(item.unit_price)) > 0.01) {
      logger.warn('createSale', 'Precio de variante modificado', {
        variantId: item.variant_id,
        clientPrice: item.unit_price,
        serverPrice: serverUnitPrice,
      })
    }

    subtotalUsd += serverUnitPrice * item.quantity
    return { ...item, unit_price: serverUnitPrice }
  })
  const customDiscountUsd = parsed.custom_discount_usd ?? null
  const promotionDiscountUsd = parsed.promotion_discount_usd ?? null

  // 1.5: IVA/IGTF calculados sobre (subtotal - descuentos) para coincidir con
  // lo que muestra el preview y con la factura. Se persisten como columnas
  // para auditoría fiscal (1.12 / P2-12).
  const afterDiscounts = Math.max(
    0,
    subtotalUsd - (customDiscountUsd ?? 0) - (promotionDiscountUsd ?? 0),
  )
  const ivaAmount = parsed.include_iva ? Math.round(afterDiscounts * 0.16 * 100) / 100 : 0
  const igtfAmount = parsed.include_igtf ? Math.round((afterDiscounts + ivaAmount) * 0.03 * 100) / 100 : 0
  const finalTotalUsd = Math.max(0, afterDiscounts + ivaAmount + igtfAmount)

  // 1.7: si la venta es en VES, el exchange rate es obligatorio (la RLS/CHECK
  // se valida también en el server schema, esto es defensa adicional).
  if (parsed.currency_paid === 'VES' && !parsed.exchange_rate_snapshot) {
    throwLogged('createSale', 'Tasa BCV requerida para ventas en VES', null, {
      saleItems: parsed.items.length,
    })
  }

  // 1.8: payment_reference saneado: sin control chars y ≤ 255 chars (el
  // CHECK en la DB ya lo enforza, pero lo recortamos para no romper la UI).
  const sanitizedPaymentReference = parsed.payment_reference?.trim()
    ? parsed.payment_reference
        .replace(/[\x00-\x1f\x7f]/g, '')
        .slice(0, 255) || null
    : null

  // P0-5 + P0-6: usar el RPC transaccional create_sale_with_items que hace
  // insert de sale + sale_items + decrement de stock en una sola transacción.
  // Falla con SQLSTATE claro si no hay stock. La columna stock_decremented se
  // inicializa en función del status.
  const salePayload = {
    customer_profile_id: customerProfileId,
    subtotal_usd: subtotalUsd,
    custom_discount_usd: customDiscountUsd,
    promotion_discount_usd: promotionDiscountUsd,
    promotion_id: parsed.promotion_id ?? null,
    final_total_usd: finalTotalUsd,
    currency_paid: parsed.currency_paid,
    exchange_rate_snapshot: parsed.currency_paid === 'USD' ? null : parsed.exchange_rate_snapshot ?? null,
    payment_reference: sanitizedPaymentReference,
    payment_type: parsed.payment_type || null,
    delivery_method: parsed.delivery_method ?? null,
    national_carrier: parsed.delivery_method === 'nacional' ? parsed.national_carrier?.trim() || null : null,
    national_agency_address: parsed.delivery_method === 'nacional' ? parsed.national_agency_address?.trim() || null : null,
    status: 'pagado' as SaleStatus,
    iva_amount_usd: ivaAmount,
    igtf_amount_usd: igtfAmount,
    after_discounts_usd: afterDiscounts,
  }

  const itemsPayload = itemsWithServerPrice.map((item) => ({
    product_id: item.product_id,
    variant_id: item.variant_id,
    quantity: item.quantity,
    unit_price_usd: item.unit_price,
  }))

  type RpcResult = { data: string | null; error: { message: string } | null }

  const { data: saleId, error: rpcError } = await (
    service.rpc as unknown as (
      fn: string,
      args: Record<string, unknown>,
    ) => Promise<RpcResult>
  )('create_sale_with_items', {
    p_sale: salePayload as unknown as Record<string, unknown>,
    p_items: itemsPayload as unknown as Record<string, unknown>,
  })

  if (rpcError || !saleId) {
    throwLogged('createSale', 'Error al crear la venta (RPC transaccional)', rpcError, {
      itemsCount: parsed.items.length,
      customerProfileId,
      rpcMessage: rpcError?.message,
    })
  }

  logger.info('createSale', 'Venta creada', {
    saleId,
    finalTotalUsd,
    ivaAmount,
    igtfAmount,
    afterDiscounts,
    items: parsed.items.length,
    currency: parsed.currency_paid,
  })

  revalidatePath('/admin/sales')
  revalidatePath(`/admin/sales/${saleId}`)
  revalidatePath('/admin/inventory')
  revalidatePath('/admin')
  revalidatePath('/admin/saved-carts')
  revalidateDashboard()

  // Limpieza del carrito guardado en segundo plano para no retrasar el redirect
  if (parsed.saved_cart_id) {
    void deleteSavedCart(parsed.saved_cart_id).catch((err) => {
      logger.error('createSale', 'No se pudo eliminar el carrito guardado en background', {
        error: err instanceof Error ? err.message : String(err),
        savedCartId: parsed.saved_cart_id,
      })
    })
  }

  return { id: saleId }
}

type DeliveryMethod = Database['public']['Enums']['delivery_method']

export type SaleStatusExtra = {
  tracking_number?: string | null
  motorizado_first_name?: string | null
  motorizado_last_name?: string | null
}

export async function updateSaleStatus(saleId: string, status: SaleStatus, extra?: SaleStatusExtra) {
  await requireL2AuthServer()
  const service = createServiceClient()

  const { data: current } = await service
    .from('sale')
    .select('id, status, delivery_method')
    .eq('id', saleId)
    .maybeSingle()

  if (!current) {
    throw new Error('La venta no existe.')
  }

  const deliveryMethod = current.delivery_method as DeliveryMethod | null

  // Validar transiciones por método de entrega
  if (status === 'enviado') {
    if (deliveryMethod === 'pickup') {
      throw new Error('Las ventas de tipo pickup usan "Listo para recoger", no "Enviado".')
    }
    if (!deliveryMethod) {
      throw new Error('Esta venta no tiene un método de entrega definido.')
    }
    if (deliveryMethod === 'nacional') {
      if (!extra?.tracking_number?.trim()) {
        throw new Error('Para envío nacional debes indicar el número de tracking.')
      }
      if (!extra?.motorizado_first_name?.trim()) {
        throw new Error('Indica el nombre del motorizado que llevó el pedido.')
      }
    } else if (deliveryMethod === 'delivery') {
      if (!extra?.motorizado_first_name?.trim() || !extra?.motorizado_last_name?.trim()) {
        throw new Error('Indica el nombre y apellido del motorizado.')
      }
    }
  }

  if (status === 'listo_para_recoger') {
    if (deliveryMethod !== 'pickup') {
      throw new Error('Solo las ventas de tipo pickup pueden marcarse como "Listo para recoger".')
    }
  }

  // P0-6: el delta de stock depende del cruce (status actual → status nuevo)
  // y del flag stock_decremented. Sin esto, cancelar-vía-dropdown o re-pagar
  // duplicaba descuentos.
  const { data: saleRow } = await service
    .from('sale')
    .select('stock_decremented')
    .eq('id', saleId)
    .maybeSingle()
  const wasStockDecremented = Boolean(saleRow?.stock_decremented)

  const willBeStockDecremented =
    status === 'pagado' || status === 'enviado' || status === 'completado'

  if (willBeStockDecremented && !wasStockDecremented) {
    // descuento
    const { data: items } = await service
      .from('sale_item')
      .select('variant_id, quantity')
      .eq('sale_id', saleId)

    if (items && items.length > 0) {
      const stockItems = items
        .filter((i) => i.variant_id)
        .map((i) => ({ variant_id: i.variant_id!, quantity: i.quantity }))

      if (stockItems.length > 0) {
        type RpcResult = { data: unknown; error: { message: string } | null }

        const { error: stockError } = await (
          service.rpc as unknown as (
            fn: string,
            args: Record<string, unknown>,
          ) => Promise<RpcResult>
        )('decrement_variant_stock', { items: stockItems })

        if (stockError) {
          throwLogged('updateSaleStatus', 'Error al reducir el stock', stockError, { saleId })
        }
      }
    }
  } else if (!willBeStockDecremented && wasStockDecremented) {
    // restauración
    await restoreStockFromSale(service, saleId)
  }

  const updatePayload: Record<string, unknown> = {
    status,
    stock_decremented: willBeStockDecremented,
  }

  if (status === 'enviado') {
    updatePayload.tracking_number = extra?.tracking_number?.trim() || null
    updatePayload.motorizado_first_name = extra?.motorizado_first_name?.trim() || null
    updatePayload.motorizado_last_name = extra?.motorizado_last_name?.trim() || null
  }

  if (status === 'listo_para_recoger') {
    updatePayload.pickup_ready_at = new Date().toISOString()
  }

  const { error } = await service.from('sale').update(updatePayload as any).eq('id', saleId)

  if (error) {
    throwLogged('updateSaleStatus', 'No se pudo actualizar la venta', error, {
      saleId,
      status,
    })
  }

  logger.info('updateSaleStatus', 'Estado de venta actualizado', { saleId, status })
  revalidatePath('/admin/sales')
  revalidatePath(`/admin/sales/${saleId}`)
  revalidatePath('/admin/inventory')
  revalidatePath('/admin')
  revalidateDashboard()
}

export async function updateSaleDelivery(saleId: string, input: z.infer<typeof saleDeliverySchema>) {
  await requireL2AuthServer()
  const service = createServiceClient()

  const { data: current } = await service
    .from('sale')
    .select('id, status')
    .eq('id', saleId)
    .maybeSingle()

  if (!current) {
    throw new Error('La venta no existe.')
  }

  if (current.status !== 'pendiente' && current.status !== 'pagado') {
    throw new Error('Solo se puede editar el método de entrega mientras la venta esté pendiente o pagada.')
  }

  const parseResult = saleDeliverySchema.safeParse(input)
  if (!parseResult.success) {
    logger.warn('updateSaleDelivery', 'Input inválido', { issues: parseResult.error.issues })
    throw new Error('Los datos de entrega son inválidos.')
  }
  const parsed = parseResult.data
  const nationalCarrier = parsed.delivery_method === 'nacional' ? parsed.national_carrier?.trim() || null : null
  const nationalAgencyAddress = parsed.delivery_method === 'nacional' ? parsed.national_agency_address?.trim() || null : null

  const updatePayload: Record<string, unknown> = {
    delivery_method: parsed.delivery_method,
    national_carrier: nationalCarrier,
    national_agency_address: nationalAgencyAddress,
  }

  // Limpiar campos que ya no aplican al cambiar de método
  if (parsed.delivery_method !== 'nacional') {
    updatePayload.tracking_number = null
    updatePayload.motorizado_first_name = null
    updatePayload.motorizado_last_name = null
    updatePayload.pickup_ready_at = null
  }

  const { error } = await service.from('sale').update(updatePayload as any).eq('id', saleId)

  if (error) {
    throwLogged('updateSaleDelivery', 'No se pudo actualizar el método de entrega', error, {
      saleId,
    })
  }

  logger.info('updateSaleDelivery', 'Método de entrega actualizado', {
    saleId,
    deliveryMethod: parsed.delivery_method,
  })
  revalidatePath(`/admin/sales/${saleId}`)
  revalidatePath('/admin/sales')
}

export async function voidSale(saleId: string) {
  await requireL2AuthServer()
  const service = createServiceClient()

  const { data: sale, error: saleError } = await service
    .from('sale')
    .select('id, status, stock_decremented')
    .eq('id', saleId)
    .maybeSingle()

  if (saleError) {
    throwLogged('voidSale', 'No se pudo consultar la venta', saleError, { saleId })
  }

  if (!sale) {
    logger.warn('voidSale', 'Venta no encontrada', { saleId })
    throw new Error('La venta no existe.')
  }

  if (sale.status === 'cancelado') {
    logger.warn('voidSale', 'Intento de anular venta ya anulada', { saleId })
    throw new Error('La venta ya se encuentra anulada.')
  }

  // P0-6: solo restaurar stock si alguna vez se descontó (puede haber
  // ventas que se crearon como 'pendiente' sin tocar stock).
  if (sale.stock_decremented) {
    await restoreStockFromSale(service, saleId)
  }

  const { error: statusError } = await service
    .from('sale')
    .update({
      status: 'cancelado' as SaleStatus,
      stock_decremented: false,
    })
    .eq('id', saleId)

  if (statusError) {
    throwLogged('voidSale', 'No se pudo anular la venta', statusError, { saleId })
  }

  logger.info('voidSale', 'Venta anulada', {
    saleId,
    stockRestored: sale.stock_decremented,
  })
  revalidatePath('/admin/sales')
  revalidatePath(`/admin/sales/${saleId}`)
  revalidatePath('/admin/inventory')
  revalidatePath('/admin')
  revalidateDashboard()
}

export async function uploadPromotionImage(file: File, scope: 'banners' | 'cards'): Promise<string> {
  // 2.13: el upload debe exigir L2 (en el archivo de promociones.ts la
  // versión canónica ya lo tenía; este duplicado se había quedado sin gate).
  await requireL2AuthServer()

  const service = createServiceClient()
  const extension = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
  const randomSuffix = Math.random().toString(36).slice(2, 10)
  const fileName = `promotions/${scope}/${Date.now()}-${randomSuffix}.${extension}`

  const { error: uploadError } = await service.storage.from('products').upload(fileName, file, { upsert: false })
  if (uploadError) {
    throwLogged('uploadPromotionImage', 'No se pudo subir la imagen', uploadError, {
      scope,
      fileName,
    })
  }

  const { data } = service.storage.from('products').getPublicUrl(fileName)
  revalidatePath('/admin/promotions')
  return data.publicUrl
}
