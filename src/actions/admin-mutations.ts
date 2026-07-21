"use server"

import { revalidatePath, revalidateTag } from 'next/cache'
import { z } from 'zod'
import { createServiceClient, toPublicStorageUrl } from '@/lib/supabase/server'
import type { Database } from '@/types/database.types'
import { requireL2AuthServer } from './l2-auth'
import { deleteSavedCart } from './cart'
import {
  productInputSchema,
  brandInputSchema,
  categoryInputSchema,
  saleInputSchema,
} from './schema/admin-mutations.schema'

type SaleStatus = Database['public']['Enums']['sale_status']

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
    throw new Error(`No se pudo subir el archivo: ${error.message}`)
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
  const parsed = productInputSchema.parse(input)
  const service = createServiceClient()

  const uploadedUrls: string[] = []
  for (const [index, file] of parsed.newFiles.entries()) {
    if (!(file instanceof File)) {
      throw new Error('El archivo de imagen del producto no es válido.')
    }

    const fileName = buildUploadedFileName(`products/${parsed.slug}`, file, index)
    const { error } = await service.storage.from('products').upload(fileName, file, { upsert: false })

    if (error) {
      throw new Error(`No se pudo subir una imagen del producto: ${error.message}`)
    }

    const { data } = service.storage.from('products').getPublicUrl(fileName)
    uploadedUrls.push(toPublicStorageUrl(data.publicUrl))
  }

  const finalImages = [...parsed.existingImages, ...uploadedUrls]
  if (finalImages.length === 0) {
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
      throw new Error(`No se pudo actualizar el producto: ${updateError.message}`)
    }

    await service.from('product_category').delete().eq('product_id', productId)
    await service.from('product_variant').delete().eq('product_id', productId)
    await service.from('product_image').delete().eq('product_id', productId)
  } else {
    const { data: insertedProduct, error: insertError } = await service
      .from('product')
      .insert(productData)
      .select('id')
      .single()

    if (insertError || !insertedProduct) {
      throw new Error(`No se pudo crear el producto: ${insertError?.message ?? 'Error desconocido'}`)
    }

    productId = insertedProduct.id
  }

  const productCategoryRows = parsed.categories.map((categoryId) => ({
    product_id: productId,
    category_id: categoryId,
  }))

  const { error: categoryError } = await service.from('product_category').insert(productCategoryRows)
  if (categoryError) {
    throw new Error(`No se pudo guardar la relación de categorías: ${categoryError.message}`)
  }

  const variantRows = parsed.variants.map((variant) => ({
    product_id: productId,
    name: variant.name,
    sku: variant.sku,
    attributes: Object.keys(variant.attributes || {}).length > 0 ? variant.attributes : {},
    stock: variant.stock,
    price_adjustment: variant.price_adjustment,
    cost_usd: variant.cost_usd ?? 0,
  }))

  const { error: variantError } = await service.from('product_variant').insert(variantRows)
  if (variantError) {
    throw new Error(`No se pudo guardar las variantes: ${variantError.message}`)
  }

  const imageRows = finalImages.map((url, index) => ({
    product_id: productId,
    image_url: url,
    display_order: index,
  }))

  const { error: imageError } = await service.from('product_image').insert(imageRows)
  if (imageError) {
    throw new Error(`No se pudo guardar las imágenes: ${imageError.message}`)
  }

  revalidateInventoryViews()
  return { id: productId }
}

export async function updateProductVariantStock(variantId: string, stock: number) {
  await requireL2AuthServer()
  const service = createServiceClient()
  const { error } = await service.from('product_variant').update({ stock }).eq('id', variantId)

  if (error) {
    throw new Error(`No se pudo actualizar el stock: ${error.message}`)
  }

  revalidateInventoryViews()
}

export async function deleteProduct(productId: string) {
  await requireL2AuthServer()
  const service = createServiceClient()

  await service.from('product_image').delete().eq('product_id', productId)
  await service.from('product_variant').delete().eq('product_id', productId)
  await service.from('product_category').delete().eq('product_id', productId)

  const { error } = await service.from('product').delete().eq('id', productId)

  if (error) {
    throw new Error(`No se pudo eliminar el producto: ${error.message}`)
  }

  revalidateInventoryViews()
}

export async function upsertBrand(input: z.infer<typeof brandInputSchema>) {
  await requireL2AuthServer()
  const parsed = brandInputSchema.parse(input)
  const service = createServiceClient()

  let logoUrl = parsed.logoUrl ?? null
  if (parsed.logoFile) {
    if (!(parsed.logoFile instanceof File)) {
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
      throw new Error(`No se pudo actualizar la marca: ${error.message}`)
    }

    revalidateCatalogViews()
    return { id: parsed.id, name: parsed.name }
  }

  const { data: createdBrand, error } = await service
    .from('brand')
    .insert(brandData)
    .select('id, name')
    .single()

  if (error || !createdBrand) {
    throw new Error(`No se pudo crear la marca: ${error?.message ?? 'Error desconocido'}`)
  }

  revalidateCatalogViews()
  return createdBrand
}

export async function upsertCategory(input: z.infer<typeof categoryInputSchema>) {
  await requireL2AuthServer()
  const parsed = categoryInputSchema.parse(input)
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
      throw new Error(`No se pudo actualizar la categoria: ${error.message}`)
    }

    revalidateCatalogViews()
    return { id: parsed.id, name: parsed.name }
  }

  const { data: createdCategory, error } = await service
    .from('category')
    .insert(categoryData)
    .select('id, name')
    .single()

  if (error || !createdCategory) {
    throw new Error(`No se pudo crear la categoria: ${error?.message ?? 'Error desconocido'}`)
  }

  revalidateCatalogViews()
  return createdCategory
}

export async function deleteCategory(categoryId: string) {
  await requireL2AuthServer()
  const service = createServiceClient()
  const { error } = await service.from('category').delete().eq('id', categoryId)

  if (error) {
    throw new Error(`No se pudo eliminar la categoria: ${error.message}`)
  }

  revalidateCatalogViews()
}

export async function createSale(input: z.infer<typeof saleInputSchema>) {
  await requireL2AuthServer()
  const parsed = saleInputSchema.parse(input)
  const service = createServiceClient()

  let customerProfileId: string | null = null
  const customerPhone = parsed.customer_phone?.trim()
  if (customerPhone) {
    const { data: customerProfile } = await service
      .from('customer_profile')
      .select('id')
      .eq('phone_number', customerPhone)
      .maybeSingle()

    customerProfileId = customerProfile?.id ?? null
  }

  const subtotalUsd = parsed.items.reduce((total, item) => total + item.quantity * item.unit_price, 0)
  const customDiscountUsd = parsed.custom_discount_usd ?? null
  const promotionDiscountUsd = parsed.promotion_discount_usd ?? null
  const finalTotalUsd = Math.max(0, subtotalUsd - (customDiscountUsd ?? 0) - (promotionDiscountUsd ?? 0))

  const { data: sale, error: saleError } = await service
    .from('sale')
    .insert({
      customer_profile_id: customerProfileId,
      subtotal_usd: subtotalUsd,
      custom_discount_usd: customDiscountUsd,
      promotion_discount_usd: promotionDiscountUsd,
      promotion_id: parsed.promotion_id ?? null,
      final_total_usd: finalTotalUsd,
      currency_paid: parsed.currency_paid,
      exchange_rate_snapshot: parsed.currency_paid === 'USD' ? null : parsed.exchange_rate_snapshot ?? null,
      payment_reference: parsed.payment_reference?.trim() || null,
      status: 'pagado' as SaleStatus,
    })
    .select('id')
    .single()

  if (saleError || !sale) {
    throw new Error(`Error al crear la venta: ${saleError?.message ?? 'Error desconocido'}`)
  }

  const itemRows = parsed.items.map((item) => ({
    sale_id: sale.id,
    product_id: item.product_id,
    variant_id: item.variant_id,
    quantity: item.quantity,
    unit_price_usd: item.unit_price,
  }))

  const { error: itemsError } = await service.from('sale_item').insert(itemRows)
  if (itemsError) {
    throw new Error(`Error al guardar los ítems: ${itemsError.message}`)
  }

  const variantIds = [...new Set(parsed.items.map((item) => item.variant_id))]
  const { data: currentVariants, error: variantsError } = await service
    .from('product_variant')
    .select('id, stock')
    .in('id', variantIds)

  if (variantsError) {
    throw new Error(`Error al consultar el inventario: ${variantsError.message}`)
  }

  const stockById = new Map((currentVariants ?? []).map((variant) => [variant.id, variant.stock]))
  await Promise.all(
    parsed.items.map(async (item) => {
      const currentStock = stockById.get(item.variant_id) ?? 0
      const newStock = Math.max(0, currentStock - item.quantity)
      const { error } = await service.from('product_variant').update({ stock: newStock }).eq('id', item.variant_id)

      if (error) {
        throw new Error(`Error al actualizar el stock: ${error.message}`)
      }
    }),
  )

  revalidatePath('/admin/sales')
  revalidatePath(`/admin/sales/${sale.id}`)
  revalidatePath('/admin/inventory')
  revalidatePath('/admin')
  revalidatePath('/admin/saved-carts')

  // Si la venta proviene de un carrito guardado, eliminarlo
  if (parsed.saved_cart_id) {
    await deleteSavedCart(parsed.saved_cart_id)
  }

  return { id: sale.id }
}

export async function updateSaleStatus(saleId: string, status: SaleStatus) {
  await requireL2AuthServer()
  const service = createServiceClient()
  const { error } = await service.from('sale').update({ status }).eq('id', saleId)

  if (error) {
    throw new Error(`No se pudo actualizar la venta: ${error.message}`)
  }

  revalidatePath('/admin/sales')
  revalidatePath(`/admin/sales/${saleId}`)
  revalidatePath('/admin/inventory')
  revalidatePath('/admin')
}

export async function voidSale(saleId: string) {
  await requireL2AuthServer()
  const service = createServiceClient()

  const { data: sale, error: saleError } = await service
    .from('sale')
    .select('id, status')
    .eq('id', saleId)
    .maybeSingle()

  if (saleError) {
    throw new Error(`No se pudo consultar la venta: ${saleError.message}`)
  }

  if (!sale) {
    throw new Error('La venta no existe.')
  }

  if (sale.status === 'cancelado') {
    throw new Error('La venta ya se encuentra anulada.')
  }

  const { data: items, error: itemsError } = await service
    .from('sale_item')
    .select('id, variant_id, quantity')
    .eq('sale_id', saleId)

  if (itemsError) {
    throw new Error(`No se pudieron obtener los ítems de la venta: ${itemsError.message}`)
  }

  const variantIds = [...new Set((items ?? []).map((item) => item.variant_id).filter(Boolean) as string[])]

  if (variantIds.length > 0) {
    const { data: variants, error: variantsError } = await service
      .from('product_variant')
      .select('id, stock')
      .in('id', variantIds)

    if (variantsError) {
      throw new Error(`No se pudo consultar el inventario: ${variantsError.message}`)
    }

    const stockById = new Map((variants ?? []).map((variant) => [variant.id, variant.stock]))

    for (const item of items ?? []) {
      if (!item.variant_id) continue
      const currentStock = stockById.get(item.variant_id) ?? 0
      const restoredStock = currentStock + item.quantity
      const { error } = await service
        .from('product_variant')
        .update({ stock: restoredStock })
        .eq('id', item.variant_id)

      if (error) {
        throw new Error(`No se pudo restaurar el stock: ${error.message}`)
      }
    }
  }

  const { error: statusError } = await service
    .from('sale')
    .update({ status: 'cancelado' as SaleStatus })
    .eq('id', saleId)

  if (statusError) {
    throw new Error(`No se pudo anular la venta: ${statusError.message}`)
  }

  revalidatePath('/admin/sales')
  revalidatePath(`/admin/sales/${saleId}`)
  revalidatePath('/admin/inventory')
  revalidatePath('/admin')
}

export async function uploadPromotionImage(file: File, scope: 'banners' | 'cards'): Promise<string> {
  const service = createServiceClient()
  const extension = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
  const randomSuffix = Math.random().toString(36).slice(2, 10)
  const fileName = `promotions/${scope}/${Date.now()}-${randomSuffix}.${extension}`

  const { error: uploadError } = await service.storage.from('products').upload(fileName, file, { upsert: false })
  if (uploadError) {
    throw new Error(`No se pudo subir la imagen: ${uploadError.message}`)
  }

  const { data } = service.storage.from('products').getPublicUrl(fileName)
  revalidatePath('/admin/promotions')
  return data.publicUrl
}
