"use server"

// Server Action: fetch BCV exchange rate and persist to global_settings.
// Cached via Next.js unstable_cache so the rate is shared across workers/instances
// instead of relying on per-process module memory.
import { unstable_cache } from "next/cache"
import { createServiceClient } from "@/lib/supabase/server"

type ApiItem = {
  moneda?: string
  promedio?: number | string
  fechaActualizacion?: string
}

export type ExchangeRateResult =
  | { success: true; rate: number; date: string; is_manual_override?: boolean }
  | { success: false; error: string; stale?: true; rate?: number; date?: string }

const fetchAndPersistRate = async (): Promise<ExchangeRateResult> => {
  try {
    const res = await fetch("https://ve.dolarapi.com/v1/cotizaciones", {
      method: "GET",
      headers: { "User-Agent": "ShopStax/1.0" },
      cache: "no-store",
    })

    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const data = await res.json()
    if (!Array.isArray(data)) throw new Error("Unexpected response format")

    const arr = data as ApiItem[]
    const usd = arr.find((d) => d?.moneda === "USD")
    if (!usd) throw new Error("USD rate not found in API response")

    const rate = Number(usd.promedio)
    const date = usd.fechaActualizacion || new Date().toISOString()

    if (Number.isNaN(rate)) throw new Error("Invalid rate value")

    try {
      const supabase = createServiceClient()
      await supabase
        .from("global_settings")
        .update({ current_bcv_rate: rate, last_updated_at: date })
        .eq("id", 1)

      const { data: gs } = await supabase
        .from("global_settings")
        .select("is_manual_override")
        .eq("id", 1)
        .maybeSingle()

      const gsRow = gs as { is_manual_override?: boolean } | null
      return { success: true, rate, date, is_manual_override: !!gsRow?.is_manual_override }
    } catch {
      return { success: true, rate, date }
    }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

// Wrapped in Next's cache handler so the result is shared across workers/instances.
const cachedFetch = (() => {
  const fn = unstable_cache(
    async () => fetchAndPersistRate(),
    ["exchange-rate"],
    { revalidate: 15 * 60, tags: ["exchange-rate"] },
  )
  return fn
})()

export async function getExchangeRate(): Promise<ExchangeRateResult> {
  return cachedFetch()
}
