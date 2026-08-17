"use server"

import { unstable_cache } from "next/cache"
import { createServiceClient } from "@/lib/supabase/server"
import { getExchangeRate } from "@/actions/exchange-rate"

export type SaleDataPoint = {
  created_at: string
  final_total_usd: number
  net_profit_usd: number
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
  monthlyNetProfit: number
}

export type DashboardData = {
  sales: SaleDataPoint[]
  promotions: PromotionUsageRow[]
  kpis: DashboardKpis
}

// Cached fetch so the dashboard is shared across workers/instances.
// Revalidate every 15 min and tag-based revalidation from sale/inventory mutations.
const fetchDashboardData = async (): Promise<DashboardData> => {
  const supabase = createServiceClient()

  const [salesResult, productsResult, lowStockResult, exchangeResult] =
    await Promise.all([
      supabase
        .from("sale")
        .select("id, created_at, final_total_usd, currency_paid, promotion_id, promotion_discount_usd, sale_item(quantity, unit_price_usd, product_variant(cost_usd), product(cost_usd))")
        .neq("status", "cancelado")
        // 2.10: limitamos a los últimos 24 meses para que el dashboard no
        // crezca indefinidamente. La agregación mensual posterior filtra
        // solo lo que necesita (12 meses visibles).
        .gte("created_at", new Date(Date.now() - 24 * 30 * 24 * 60 * 60 * 1000).toISOString())
        .order("created_at", { ascending: true })
        .limit(5000),

      supabase
        .from("product")
        .select("id", { count: "exact" })
        .eq("is_published", true),

      supabase
        .from("inventory")
        .select("product_id, current_stock, min_threshold"),

      getExchangeRate(),
    ])

  type SaleRow = {
    created_at: string
    final_total_usd: number
    promotion_id: string | null
    promotion_discount_usd: number | null
    sale_item: Array<{
      quantity: number
      unit_price_usd: number
      product_variant: { cost_usd: number } | null
      product: { cost_usd: number } | null
    }> | null
  }

  const sales: SaleDataPoint[] = ((salesResult.data ?? []) as unknown as SaleRow[]).map((s) => {
    const net_profit_usd = (s.sale_item ?? []).reduce((sum, item) => {
      const unitPrice = Number(item.unit_price_usd)
      const baseCost = Number(item.product?.cost_usd ?? 0)
      const variantCostDelta = Number(item.product_variant?.cost_usd ?? 0)
      const unitCost = baseCost + variantCostDelta
      return sum + (unitPrice - unitCost) * item.quantity
    }, 0)

    return {
      created_at: s.created_at,
      final_total_usd: Number(s.final_total_usd),
      net_profit_usd: Math.round(net_profit_usd * 100) / 100,
      currency_paid: (s as { currency_paid?: string | null }).currency_paid ?? null,
      promotion_id: s.promotion_id,
      promotion_discount_usd: s.promotion_discount_usd != null ? Number(s.promotion_discount_usd) : null,
    }
  })

  const totalProducts = (productsResult as { count?: number }).count ?? 0

  const lowStockCount = (lowStockResult.data ?? []).filter(
    (row) => Number(row.current_stock) <= Number(row.min_threshold ?? 5)
  ).length

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const monthlyRevenue = sales
    .filter((s) => s.created_at >= startOfMonth)
    .reduce((sum, s) => sum + s.final_total_usd, 0)
  const monthlyNetProfit = sales
    .filter((s) => s.created_at >= startOfMonth)
    .reduce((sum, s) => sum + s.net_profit_usd, 0)

  const bcvRate =
    exchangeResult && "success" in exchangeResult && exchangeResult.success
      ? (exchangeResult as { rate: number }).rate
      : null

  const kpis: DashboardKpis = {
    totalProducts,
    lowStockCount,
    bcvRate,
    monthlyRevenue,
    monthlyNetProfit,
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

const cachedFetchDashboardData = (() => {
  const fn = unstable_cache(
    async () => fetchDashboardData(),
    ["dashboard-data"],
    { revalidate: 15 * 60, tags: ["dashboard"] },
  )
  return fn
})()

export async function getDashboardData(): Promise<DashboardData> {
  return cachedFetchDashboardData()
}
