import { z } from 'zod'

export const MAX_PROMOTION_BANNERS = 5
export const MAX_PROMOTION_CARDS = 3
export const promotionTargetTypes = ["PRODUCT", "CATEGORY", "BRAND"] as const
export const promotionDiscountTypes = ["PERCENTAGE", "FIXED_AMOUNT"] as const

export const bannerInputSchema = z.object({
  id: z.uuid().optional(),
  title: z.string().min(1),
  subtitle: z.string().nullable().optional(),
  image_url: z.string().min(1),
  chip_text: z.string().nullable().optional(),
  chip_icon_class: z.string().nullable().optional(),
  primary_button_text: z.string().nullable().optional(),
  secondary_button_text: z.string().nullable().optional(),
  secondary_button_url: z.string().nullable().optional(),
  link_url: z.string().nullable().optional(),
  discount_badge: z.string().nullable().optional(),
  sort_order: z.number().int().default(0).optional(),
  is_active: z.boolean().default(true).optional(),
})

export const cardInputSchema = z.object({
  id: z.uuid().optional(),
  title: z.string().min(1),
  subtitle: z.string().nullable().optional(),
  image_url: z.string().min(1),
  primary_button_text: z.string().nullable().optional(),
  link_url: z.string().nullable().optional(),
  type: z.enum(["discount", "brand", "category"]),
  discount_badge: z.string().nullable().optional(),
  sort_order: z.number().int().default(0).optional(),
  is_active: z.boolean().default(true).optional(),
})

export const promotionInputSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().min(1),
  discount_type: z.enum(promotionDiscountTypes),
  discount_value: z.number().min(0.01),
  target_type: z.enum(promotionTargetTypes),
  target_id: z.string().uuid().optional().nullable(),
  min_price_threshold: z.number().min(0).optional().nullable(),
  start_date: z.string().datetime().optional().nullable(),
  end_date: z.string().datetime().optional().nullable(),
  is_active: z.boolean().default(true).optional(),
})

export const idSchema = z.uuid()
