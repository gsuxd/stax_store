"use client"

import { useEffect, useState } from "react"
import {
  getExchangeRate,
  type ExchangeRateResult,
} from "@/actions/exchange-rate"

export default function useExchangeRate() {
  const [rate, setRate] = useState<number | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [isManualOverride, setIsManualOverride] = useState<boolean | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let mounted = true

    // Call server action; update state from async callbacks only
    getExchangeRate()
      .then((res: ExchangeRateResult) => {
        if (!mounted || controller.signal.aborted) return
        if (res.success) {
          setRate(res.rate)
          const maybeManual = res.is_manual_override
          if (typeof maybeManual === "boolean") setIsManualOverride(maybeManual)
        } else {
          setError(res.error ?? "No disponible")
          if (res.stale && typeof res.rate === "number") {
            setRate(res.rate)
          }
        }
      })
      .catch((e: unknown) => {
        if (!mounted || controller.signal.aborted) return
        const msg = e instanceof Error ? e.message : String(e)
        setError(msg)
      })
      .finally(() => {
        if (!mounted || controller.signal.aborted) return
        setLoading(false)
      })

    return () => {
      mounted = false
      controller.abort()
    }
  }, [])

  return { rate, loading, error, isManualOverride }
}
