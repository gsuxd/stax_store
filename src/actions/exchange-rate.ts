"use server"

// Server Action: fetch BCV exchange rate and persist to global_settings
// This function uses an in-memory cache (TTL 15 minutes) to avoid excess fetches.
import { createServiceClient } from "@/lib/supabase/server"

type ApiItem = {
  moneda?: string
  promedio?: number | string
  fechaActualizacion?: string
}

export type ExchangeRateResult =
  | { success: true; rate: number; date: string; is_manual_override?: boolean }
  | { success: false; error: string; stale?: true; rate?: number; date?: string }

let cachedRate: { rate: number; date: string } | null = null
let cacheTimestamp = 0
const TTL = 15 * 60 * 1000 // 15 minutes

export async function getExchangeRate(): Promise<ExchangeRateResult> {
  const now = Date.now()
  // Serve cache if fresh
  if (cachedRate && now - cacheTimestamp < TTL) {
    return { success: true, rate: cachedRate.rate, date: cachedRate.date }
  }

  try {
    const res = await fetch("https://ve.dolarapi.com/v1/cotizaciones", {
      method: "GET",
      headers: { "User-Agent": "StaxStore/1.0" },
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

    // Update in-memory cache
    cachedRate = { rate, date }
    cacheTimestamp = Date.now()

    // Persist to DB (global_settings row id=1) using service client
    try {
      const supabase = createServiceClient()
      await supabase
        .from("global_settings")
        .update({ current_bcv_rate: rate, last_updated_at: date })
        .eq("id", 1)

      // Read back manual override flag for consumers
      const { data: gs } = await supabase
        .from("global_settings")
        .select("is_manual_override")
        .eq("id", 1)
        .maybeSingle()

      const gsRow = gs as { is_manual_override?: boolean } | null
      const is_manual_override = !!gsRow?.is_manual_override

      return { success: true, rate, date, is_manual_override }
    } catch (dbErr: unknown) {
      // Persist failure should not block returning the fetched rate
      return { success: true, rate, date }
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    if (cachedRate) {
      return {
        success: false,
        error: message,
        stale: true,
        rate: cachedRate.rate,
        date: cachedRate.date,
      }
    }

    return { success: false, error: message }
  }
}
