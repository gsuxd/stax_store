"use server"

import { createClient } from "@/lib/supabase/server"
import { getExchangeRate } from "@/actions/exchange-rate"

export type SaleDataPoint = {
  created_at: string
  final_total_usd: number
  currency_paid: string | null
  promotion_id: string | null
  promotion_discount_usd: number | null
}

export type PromotionUsageRow = {
  name: string
  count: number
  totalDiscount: number
}

export type DashboardKpis = {
  totalProducts: number
  lowStockCount: number
  bcvRate: number | null
  monthlyRevenue: number
}

export type DashboardData = {
  sales: SaleDataPoint[]
  promotions: PromotionUsageRow[]
  kpis: DashboardKpis
}

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = await createClient()

  const [salesResult, productsResult, lowStockResult, exchangeResult] =
    await Promise.all([
      supabase
        .from("sale")
        .select("created_at, final_total_usd, currency_paid, promotion_id, promotion_discount_usd")
        .neq("status", "cancelado")
        .order("created_at", { ascending: true }),

      supabase
        .from("product")
        .select("id", { count: "exact" })
        .eq("is_published", true),

      supabase
        .from("inventory")
        .select("product_id, current_stock, min_threshold"),

      getExchangeRate(),
    ])

  const sales: SaleDataPoint[] = (salesResult.data ?? []).map((s) => ({
    created_at: s.created_at as string,
    final_total_usd: Number(s.final_total_usd),
    currency_paid: s.currency_paid,
    promotion_id: s.promotion_id,
    promotion_discount_usd: s.promotion_discount_usd != null ? Number(s.promotion_discount_usd) : null,
  }))

  const totalProducts = (productsResult as { count?: number }).count ?? 0

  const lowStockCount = (lowStockResult.data ?? []).filter(
    (row) => Number(row.current_stock) <= Number(row.min_threshold ?? 5)
  ).length

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const monthlyRevenue = sales
    .filter((s) => s.created_at >= startOfMonth)
    .reduce((sum, s) => sum + s.final_total_usd, 0)

  const bcvRate =
    exchangeResult && "success" in exchangeResult && exchangeResult.success
      ? (exchangeResult as { rate: number }).rate
      : null

  const kpis: DashboardKpis = {
    totalProducts,
    lowStockCount,
    bcvRate,
    monthlyRevenue,
  }

  const promotionMap = new Map<string, { count: number; totalDiscount: number }>()
  for (const s of sales) {
    if (!s.promotion_id) continue
    const entry = promotionMap.get(s.promotion_id) ?? { count: 0, totalDiscount: 0 }
    entry.count++
    entry.totalDiscount += s.promotion_discount_usd ?? 0
    promotionMap.set(s.promotion_id, entry)
  }

  const promoIds = Array.from(promotionMap.keys())
  const promoNameMap = new Map<string, string>()
  if (promoIds.length > 0) {
    const { data: promos } = await supabase
      .from("promotion")
      .select("id, name")
      .in("id", promoIds)
    for (const p of promos ?? []) {
      promoNameMap.set(p.id, p.name)
    }
  }

  const promotions: PromotionUsageRow[] = Array.from(promotionMap.entries())
    .map(([id, val]) => ({
      name: promoNameMap.get(id) ?? "Promoción eliminada",
      count: val.count,
      totalDiscount: val.totalDiscount,
    }))
    .sort((a, b) => b.count - a.count)

  return { sales, promotions, kpis }
}
