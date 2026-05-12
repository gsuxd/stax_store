import { getPromotionBanners } from "@/actions/promotions"
import PromotionBannersClient from "@/components/storefront/PromotionBannersClient"

export default async function PromotionBanners() {
  let banners = []

  try {
    banners = await getPromotionBanners()
  } catch {
    return null
  }

  if (!banners.length) return null

  return <PromotionBannersClient banners={banners} />
}
