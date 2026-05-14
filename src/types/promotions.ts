import type { Database } from "@/types/database.types"

export type PromotionBanner =
  Database["public"]["Tables"]["promotion_banners"]["Row"]

export type PromotionCard =
  Database["public"]["Tables"]["promotion_cards"]["Row"]

export type PromotionCardType = "discount" | "brand" | "category"

export type PromotionBannerInput = {
  id?: string
  title: string
  subtitle?: string | null
  image_url: string
  chip_text?: string | null
  chip_icon_class?: string | null
  primary_button_text?: string | null
  secondary_button_text?: string | null
  secondary_button_url?: string | null
  link_url?: string | null
  discount_badge?: string | null
  sort_order?: number
  is_active?: boolean
}

export type PromotionOption = {
  id: string
  name: string
  discount_type: string | null
  discount_value: number
  target_type: string | null
  min_price_threshold: number | null
}

export type PromotionCardInput = {
  id?: string
  title: string
  subtitle?: string | null
  image_url: string
  primary_button_text?: string | null
  link_url?: string | null
  type: PromotionCardType
  discount_badge?: string | null
  sort_order?: number
  is_active?: boolean
}
