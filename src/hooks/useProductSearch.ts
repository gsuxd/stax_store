"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { searchProducts, type ProductCardData, type SearchResponse } from "@/actions/search"

export type ProductSearchSortBy = "relevance" | "price_asc" | "price_desc" | "newest"

export type ProductSearchFilters = {
  query: string
  categoryIds?: string[]
  brandId?: string
  minPrice?: number
  maxPrice?: number
  sortBy: ProductSearchSortBy
  limit: number
}

type UseProductSearchOptions = {
  initialFilters?: Partial<ProductSearchFilters>
  initialPage?: number
  infiniteScroll?: boolean
}

type SearchTimer = number | null

const DEFAULT_LIMIT = 12
const QUERY_DEBOUNCE_MS = 300
const FILTER_DEBOUNCE_MS = 150

function clampLimit(value: number) {
  return Math.min(50, Math.max(1, value))
}

function normalizeFilters(initialFilters?: Partial<ProductSearchFilters>): ProductSearchFilters {
  return {
    query: initialFilters?.query?.trim() ?? "",
    categoryIds:
      // support legacy single category value
      (initialFilters as any)?.categoryIds?.slice?.() ?? ((initialFilters as any)?.categoryId ? [(initialFilters as any).categoryId] : undefined) ?? undefined,
    brandId: initialFilters?.brandId || undefined,
    minPrice: initialFilters?.minPrice,
    maxPrice: initialFilters?.maxPrice,
    sortBy: initialFilters?.sortBy ?? "relevance",
    limit: clampLimit(initialFilters?.limit ?? DEFAULT_LIMIT),
  }
}

function normalizePage(value?: number) {
  return Math.max(1, Math.floor(value ?? 1))
}

export type UseProductSearchResult = {
  filters: ProductSearchFilters
  products: ProductCardData[]
  totalCount: number
  loading: boolean
  error: string | null
  page: number
  setFilter: <K extends keyof ProductSearchFilters>(key: K, value: ProductSearchFilters[K]) => void
  replaceState: (nextFilters: Partial<ProductSearchFilters>, nextPage?: number) => void
  resetFilters: () => void
  goToPage: (page: number) => void
  applyFilters: () => void
  fetchProducts: (pageOverride?: number) => Promise<SearchResponse | undefined>
}

export default function useProductSearch(
  options: UseProductSearchOptions = {},
): UseProductSearchResult {
  const initialFilters = normalizeFilters(options.initialFilters)
  const initialPage = normalizePage(options.initialPage)

  const [filters, setFilters] = useState<ProductSearchFilters>(initialFilters)
  const [products, setProducts] = useState<ProductCardData[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(initialPage)

  const filtersRef = useRef(filters)
  const pageRef = useRef(page)
  const requestIdRef = useRef(0)
  const mountedRef = useRef(true)
  const queryTimerRef = useRef<SearchTimer>(null)
  const filterTimerRef = useRef<SearchTimer>(null)
  const previousFiltersRef = useRef<ProductSearchFilters | null>(null)

  const clearTimers = useCallback(() => {
    if (queryTimerRef.current) {
      clearTimeout(queryTimerRef.current)
      queryTimerRef.current = null
    }

    if (filterTimerRef.current) {
      clearTimeout(filterTimerRef.current)
      filterTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    filtersRef.current = filters
  }, [filters])

  useEffect(() => {
    pageRef.current = page
  }, [page])

  const runSearch = useCallback(
    async (
      searchFilters: ProductSearchFilters,
      searchPage: number,
      appendResults: boolean,
    ): Promise<SearchResponse | undefined> => {
      const requestId = ++requestIdRef.current
      setLoading(true)
      setError(null)

      const normalizedPayload = {
        ...searchFilters,
        minPrice: searchFilters.minPrice ?? undefined,
        maxPrice: searchFilters.maxPrice ?? undefined,
        page: searchPage,
        limit: searchFilters.limit,
      }

      try {
        const response = await searchProducts(normalizedPayload as Parameters<typeof searchProducts>[0])

        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return response
        }

        setProducts((current) => (appendResults ? [...current, ...response.products] : response.products))
        setTotalCount(response.totalCount)
        setPage(response.currentPage)
        return response
      } catch (searchError) {
        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return undefined
        }

        const message = searchError instanceof Error ? searchError.message : "No se pudieron cargar los productos"
        setError(message)
        if (!appendResults) {
          setProducts([])
          setTotalCount(0)
        }
        return undefined
      } finally {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setLoading(false)
        }
      }
    },
    [],
  )

  useEffect(() => {
    mountedRef.current = true
    void runSearch(filtersRef.current, 1, false)

    return () => {
      mountedRef.current = false
      clearTimers()
    }
  }, [clearTimers, runSearch])

  useEffect(() => {
    const previousFilters = previousFiltersRef.current
    previousFiltersRef.current = filters

    if (!previousFilters) {
      return
    }

    const queryChanged = previousFilters.query !== filters.query
    const immediateChanged =
      // compare categoryIds arrays by joined string (handles undefined)
      (previousFilters.categoryIds?.join(",") ?? "") !== (filters.categoryIds?.join(",") ?? "") ||
      previousFilters.brandId !== filters.brandId ||
      previousFilters.minPrice !== filters.minPrice ||
      previousFilters.maxPrice !== filters.maxPrice ||
      previousFilters.sortBy !== filters.sortBy ||
      previousFilters.limit !== filters.limit

    if (!queryChanged && !immediateChanged) {
      return
    }

    clearTimers()
    setPage(1)

    const delay = queryChanged ? QUERY_DEBOUNCE_MS : FILTER_DEBOUNCE_MS
    const timer = window.setTimeout(() => {
      void runSearch(filtersRef.current, 1, false)
    }, delay)

    if (queryChanged) {
      queryTimerRef.current = timer
    } else {
      filterTimerRef.current = timer
    }

    return () => {
      clearTimeout(timer)
    }
  }, [clearTimers, filters, runSearch])

  const setFilter = useCallback(
    <K extends keyof ProductSearchFilters>(key: K, value: ProductSearchFilters[K]) => {
      setFilters((current) => {
        if (key === "limit") {
          const normalizedLimit = clampLimit(Number(value))
          return { ...current, limit: normalizedLimit }
        }

        if (key === "query") {
          return { ...current, query: String(value ?? "") }
        }

        return {
          ...current,
          [key]: value ?? undefined,
        }
      })

      setPage(1)
    },
    [],
  )

  const replaceState = useCallback((nextFilters: Partial<ProductSearchFilters>, nextPage?: number) => {
    setFilters(normalizeFilters(nextFilters))
    setPage(normalizePage(nextPage))
  }, [])

  const resetFilters = useCallback(() => {
    const nextFilters = normalizeFilters({ limit: initialFilters.limit })
    clearTimers()
    setFilters(nextFilters)
    setPage(1)
    void runSearch(nextFilters, 1, false)
  }, [clearTimers, initialFilters.limit, runSearch])

  const applyFilters = useCallback(() => {
    clearTimers()
    const currentFilters = filtersRef.current
    setPage(1)
    void runSearch(currentFilters, 1, false)
  }, [clearTimers, runSearch])

  const goToPage = useCallback(
    (nextPage: number) => {
      const targetPage = Math.max(1, nextPage)
      const currentPage = pageRef.current
      const appendResults = options.infiniteScroll === true && targetPage > currentPage

      clearTimers()
      setPage(targetPage)
      void runSearch(filtersRef.current, targetPage, appendResults)
    },
    [clearTimers, options.infiniteScroll, runSearch],
  )

  return {
    filters,
    products,
    totalCount,
    loading,
    error,
    page,
    setFilter,
    replaceState,
    resetFilters,
    goToPage,
    applyFilters,
    fetchProducts: (pageOverride = pageRef.current) => runSearch(filtersRef.current, pageOverride, false),
  }
}