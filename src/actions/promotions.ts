"use server"

import { cacheLife, cacheTag, revalidateTag } from "next/cache"
import { createServiceClient, toPublicStorageUrl } from "@/lib/supabase/server"
import { requireL2AuthServer } from "./l2-auth"
import type {
  PromotionBanner,
  PromotionBannerInput,
  PromotionCard,
  PromotionCardInput,
  Promotion,
  PromotionInput,
} from "@/types/promotions"
import {
  MAX_PROMOTION_BANNERS,
  MAX_PROMOTION_CARDS,
  bannerInputSchema,
  cardInputSchema,
  promotionInputSchema,
  idSchema,
} from "./schema/promotions.schema"

export async function getPromotions(): Promise<Promotion[]> {
  'use cache'
  cacheLife('storefront')
  cacheTag('promotions')

  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from("promotion")
    .select("*")
    .order("name", { ascending: true })

  if (error) {
    throw new Error(`Error fetching promotions: ${error.message}`)
  }

  return data ?? []
}

export async function getPromotionBanners(): Promise<PromotionBanner[]> {
  'use cache'
  cacheLife('storefront')
  cacheTag('promotions')

  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from("promotion_banners")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .limit(MAX_PROMOTION_BANNERS)

  if (error) {
    throw new Error(`Error fetching promotion banners: ${error.message}`)
  }

  return data ?? []
}

export async function getPromotionCards(): Promise<PromotionCard[]> {
  'use cache'
  cacheLife('storefront')
  cacheTag('promotions')

  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from("promotion_cards")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .limit(MAX_PROMOTION_CARDS)

  if (error) {
    throw new Error(`Error fetching promotion cards: ${error.message}`)
  }

  return data ?? []
}

export async function upsertPromotionBanner(
  data: PromotionBannerInput,
): Promise<PromotionBanner> {
  await requireL2AuthServer()
  const parsed = bannerInputSchema.parse(data)
  const supabase = createServiceClient()

  const { id, ...payload } = parsed

  if (!id) {
    const { count, error: countError } = await supabase
      .from("promotion_banners")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true)

    if (countError) {
      throw new Error(`Error checking promotion banner limit: ${countError.message}`)
    }

    if ((count ?? 0) >= MAX_PROMOTION_BANNERS) {
      throw new Error(`Solo puedes tener hasta ${MAX_PROMOTION_BANNERS} banners destacados activos`)
    }
  }

  if (id) {
    const { data: updated, error } = await supabase
      .from("promotion_banners")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single()

    if (error) {
      throw new Error(`Error updating promotion banner: ${error.message}`)
    }

    revalidateTag("promotions", "max")
    return updated
  }

  const { data: inserted, error } = await supabase
    .from("promotion_banners")
    .insert(payload)
    .select("*")
    .single()

  if (error) {
    throw new Error(`Error creating promotion banner: ${error.message}`)
  }

  revalidateTag("promotions", "max")
  return inserted
}

export async function upsertPromotionCard(
  data: PromotionCardInput,
): Promise<PromotionCard> {
  await requireL2AuthServer()
  const parsed = cardInputSchema.parse(data)
  const supabase = createServiceClient()

  const { id, ...payload } = parsed

  if (!id) {
    const { count, error: countError } = await supabase
      .from("promotion_cards")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true)

    if (countError) {
      throw new Error(`Error checking promotion card limit: ${countError.message}`)
    }

    if ((count ?? 0) >= MAX_PROMOTION_CARDS) {
      throw new Error(`Solo puedes tener hasta ${MAX_PROMOTION_CARDS} tarjetas promocionales activas`)
    }
  }

  if (id) {
    const { data: updated, error } = await supabase
      .from("promotion_cards")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single()

    if (error) {
      throw new Error(`Error updating promotion card: ${error.message}`)
    }

    revalidateTag("promotions", "max")
    return updated
  }

  const { data: inserted, error } = await supabase
    .from("promotion_cards")
    .insert(payload)
    .select("*")
    .single()

  if (error) {
    throw new Error(`Error creating promotion card: ${error.message}`)
  }

  revalidateTag("promotions", "max")
  return inserted
}

export async function deletePromotionBanner(id: string): Promise<void> {
  await requireL2AuthServer()
  const parsedId = idSchema.parse(id)
  const supabase = createServiceClient()

  const { error } = await supabase
    .from("promotion_banners")
    .delete()
    .eq("id", parsedId)

  if (error) {
    throw new Error(`Error deleting promotion banner: ${error.message}`)
  }

  revalidateTag("promotions", "max")
}

export async function deletePromotionCard(id: string): Promise<void> {
  await requireL2AuthServer()
  const parsedId = idSchema.parse(id)
  const supabase = createServiceClient()

  const { error } = await supabase
    .from("promotion_cards")
    .delete()
    .eq("id", parsedId)

  if (error) {
    throw new Error(`Error deleting promotion card: ${error.message}`)
  }

  revalidateTag("promotions", "max")
}

export async function upsertPromotion(data: PromotionInput): Promise<Promotion> {
  await requireL2AuthServer()
  const parsed = promotionInputSchema.parse(data)
  const supabase = createServiceClient()

  const { id, ...payload } = parsed

  if (id) {
    const { data: updated, error } = await supabase
      .from("promotion")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single()

    if (error) {
      throw new Error(`Error updating promotion: ${error.message}`)
    }

    revalidateTag("promotions", "max")
    return updated
  }

  const { data: inserted, error } = await supabase
    .from("promotion")
    .insert(payload)
    .select("*")
    .single()

  if (error) {
    throw new Error(`Error creating promotion: ${error.message}`)
  }

  revalidateTag("promotions", "max")
  return inserted
}

export async function deletePromotion(id: string): Promise<void> {
  await requireL2AuthServer()
  const parsedId = idSchema.parse(id)
  const supabase = createServiceClient()

  const { error } = await supabase
    .from("promotion")
    .delete()
    .eq("id", parsedId)

  if (error) {
    throw new Error(`Error deleting promotion: ${error.message}`)
  }

  revalidateTag("promotions", "max")
}

export async function uploadPromotionImage(file: File, scope: 'banners' | 'cards'): Promise<string> {
  await requireL2AuthServer()
  const supabase = createServiceClient()
  const extension = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
  const randomSuffix = Math.random().toString(36).slice(2, 10)
  const fileName = `promotions/${scope}/${Date.now()}-${randomSuffix}.${extension}`

  const { error: uploadError } = await supabase.storage.from('products').upload(fileName, file, { upsert: false })
  if (uploadError) {
    throw new Error(`No se pudo subir la imagen: ${uploadError.message}`)
  }

  const { data } = supabase.storage.from('products').getPublicUrl(fileName)
  return toPublicStorageUrl(data.publicUrl)
}

