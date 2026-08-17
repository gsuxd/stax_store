"use server"

import { createClient, createServiceClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { logger, throwLogged } from '@/lib/logger'
import { requireL2AuthServer } from './l2-auth'

// TODO: Quitar 'as any' cuando se regenere Database tras aplicar la migración saved_cart

// Tipo para un ítem del carrito guardado (snapshot ligero)
export type SavedCartItem = {
  product_id: string
  variant_id: string | null
  variant_sku: string | null
  name: string
  sku: string
  price_usd: number
  quantity: number
  image_url: string | null
}

// Payload para guardar el carrito
export type SaveCartPayload = {
  items: SavedCartItem[]
  subtotal_usd: number
  iva_usd: number
  total_usd: number
  customer_name?: string
  customer_phone?: string
  customer_email?: string
  notes?: string
}

// Resultado del carrito guardado completo
export type SavedCart = {
  id: string
  customer_name: string | null
  customer_phone: string | null
  customer_email: string | null
  cart_data: SavedCartItem[]
  subtotal_usd: number
  iva_usd: number
  total_usd: number
  notes: string | null
  status: string
  created_at: string
  attended_at: string | null
}

/**
 * Guarda el carrito en la base de datos y devuelve el ID.
 * El storefront llama esto ANTES de redirigir a WhatsApp.
 * Devuelve también el shareToken para construir el link público sin
 * filtrar el UUID interno.
 */
export async function saveCart(
  payload: SaveCartPayload,
): Promise<{ id: string; shareToken: string }> {
  const supabase = await createClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result: any = await supabase
    .from('saved_cart' as any)
    .insert({
      customer_name: payload.customer_name?.trim() || null,
      customer_phone: payload.customer_phone?.trim() || null,
      customer_email: payload.customer_email?.trim() || null,
      cart_data: payload.items as unknown as Json,
      subtotal_usd: payload.subtotal_usd,
      iva_usd: payload.iva_usd,
      total_usd: payload.total_usd,
      notes: payload.notes?.trim() || null,
      status: 'pending',
    })
    .select('id, share_token')
    .single()

  if (result.error || !result.data) {
    throwLogged('saveCart', 'Error al guardar el carrito', result.error, {
      itemsCount: payload.items.length,
    })
  }

  logger.info('saveCart', 'Carrito guardado', { cartId: result.data.id })
  return {
    id: result.data.id,
    shareToken: (result.data.share_token as string) ?? '',
  }
}

/**
 * Obtiene un carrito guardado por ID (admin).
 * P0-7: requiere L2; antes era accesible sin auth vía service-role.
 */
export async function getSavedCart(cartId: string): Promise<SavedCart | null> {
  await requireL2AuthServer()

  const service = createServiceClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result: any = await service
    .from('saved_cart' as any)
    .select('*')
    .eq('id', cartId)
    .single()

  if (result.error || !result.data) return null

  const d = result.data
  return {
    id: d.id,
    customer_name: d.customer_name,
    customer_phone: d.customer_phone,
    customer_email: d.customer_email,
    cart_data: (d.cart_data as unknown as SavedCartItem[]) ?? [],
    subtotal_usd: d.subtotal_usd,
    iva_usd: d.iva_usd,
    total_usd: d.total_usd,
    notes: d.notes,
    status: d.status,
    created_at: d.created_at,
    attended_at: d.attended_at,
  }
}

/**
 * Lista los carritos guardados (admin), más recientes primero.
 * P0-7: requiere L2.
 */
export async function listSavedCarts(): Promise<SavedCart[]> {
  await requireL2AuthServer()

  const service = createServiceClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result: any = await service
    .from('saved_cart' as any)
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50)

  if (!result.data) return []

  return result.data.map((row: any) => ({
    id: row.id,
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    customer_email: row.customer_email,
    cart_data: (row.cart_data as unknown as SavedCartItem[]) ?? [],
    subtotal_usd: row.subtotal_usd,
    iva_usd: row.iva_usd,
    total_usd: row.total_usd,
    notes: row.notes,
    status: row.status,
    created_at: row.created_at,
    attended_at: row.attended_at,
  }))
}

/**
 * Actualiza el estado de un carrito guardado (admin).
 * P0-7: requiere L2.
 */
export async function updateSavedCartStatus(
  cartId: string,
  status: 'pending' | 'attended' | 'completed' | 'cancelled',
): Promise<void> {
  await requireL2AuthServer()

  const service = createServiceClient()

  const update: Record<string, unknown> = { status }
  if (status === 'attended') {
    update.attended_at = new Date().toISOString()
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result: any = await service
    .from('saved_cart' as any)
    .update(update)
    .eq('id', cartId)

  if (result.error) {
    throwLogged('updateSavedCartStatus', 'Error al actualizar el estado', result.error, {
      cartId,
      status,
    })
  }

  logger.info('updateSavedCartStatus', 'Estado de carrito actualizado', { cartId, status })
  revalidatePath('/admin/saved-carts')
}

/**
 * Elimina un carrito guardado (admin).
 * Se usa cuando el carrito se convierte en una venta formal.
 * P0-7: requiere L2.
 */
export async function deleteSavedCart(cartId: string): Promise<void> {
  await requireL2AuthServer()

  const service = createServiceClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result: any = await service
    .from('saved_cart' as any)
    .delete()
    .eq('id', cartId)

  if (result.error) {
    throwLogged('deleteSavedCart', 'Error al eliminar el carrito', result.error, { cartId })
  }

  logger.info('deleteSavedCart', 'Carrito eliminado', { cartId })
  revalidatePath('/admin/saved-carts')
  revalidatePath(`/cart/share/${cartId}`)
}

/**
 * Verifica qué ítems del carrito están sin stock.
 * Devuelve un array de variantId sin stock.
 */
export async function checkCartItemsStock(
  items: { variantId?: string | null }[],
): Promise<string[]> {
  const variantIds = items
    .map((i) => i.variantId)
    .filter((id): id is string => Boolean(id))

  if (variantIds.length === 0) return []

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('product_variant')
    .select('id')
    .in('id', variantIds)
    .lte('stock', 0)

  if (error) {
    logger.error('checkCartItemsStock', 'Error al verificar stock', { error: error.message })
    return []
  }

  return (data ?? []).map((v) => v.id)
}

// Tipo JSON para Supabase
type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]
