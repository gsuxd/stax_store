"use client"

import { useEffect, useState } from "react"
import {
  getPromotionBanners,
  getPromotionCards,
} from "@/actions/promotions"
import type { PromotionBanner, PromotionCard } from "@/types/promotions"

type HookState<T> = {
  data: T
  loading: boolean
  error: string | null
}

const CACHE_TTL_MS = 5 * 60 * 1000

type CacheEntry<T> = {
  data: T
  timestamp: number
}

let bannersCache: CacheEntry<PromotionBanner[]> | null = null
let cardsCache: CacheEntry<PromotionCard[]> | null = null

function isCacheValid(timestamp: number): boolean {
  return Date.now() - timestamp < CACHE_TTL_MS
}

export function usePromotionBanners(): HookState<PromotionBanner[]> {
  const initialFromCache =
    bannersCache && isCacheValid(bannersCache.timestamp)
      ? bannersCache.data
      : []

  const [data, setData] = useState<PromotionBanner[]>(initialFromCache)
  const [loading, setLoading] = useState<boolean>(
    !(bannersCache && isCacheValid(bannersCache.timestamp)),
  )
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let mounted = true

    if (bannersCache && isCacheValid(bannersCache.timestamp)) {
      return () => {
        mounted = false
        controller.abort()
      }
    }

    getPromotionBanners()
      .then((rows) => {
        if (!mounted || controller.signal.aborted) return
        bannersCache = { data: rows, timestamp: Date.now() }
        setData(rows)
      })
      .catch((e: unknown) => {
        if (!mounted || controller.signal.aborted) return
        const message = e instanceof Error ? e.message : String(e)
        setError(message)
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

  return { data, loading, error }
}

export function usePromotionCards(): HookState<PromotionCard[]> {
  const initialFromCache =
    cardsCache && isCacheValid(cardsCache.timestamp) ? cardsCache.data : []

  const [data, setData] = useState<PromotionCard[]>(initialFromCache)
  const [loading, setLoading] = useState<boolean>(
    !(cardsCache && isCacheValid(cardsCache.timestamp)),
  )
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let mounted = true

    if (cardsCache && isCacheValid(cardsCache.timestamp)) {
      return () => {
        mounted = false
        controller.abort()
      }
    }

    getPromotionCards()
      .then((rows) => {
        if (!mounted || controller.signal.aborted) return
        cardsCache = { data: rows, timestamp: Date.now() }
        setData(rows)
      })
      .catch((e: unknown) => {
        if (!mounted || controller.signal.aborted) return
        const message = e instanceof Error ? e.message : String(e)
        setError(message)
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

  return { data, loading, error }
}
