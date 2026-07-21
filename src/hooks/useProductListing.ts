"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import useProductSearch, { type ProductSearchFilters } from "@/hooks/useProductSearch"
import { getBrandsForCategories } from "@/actions/search"

type FilterOption = {
  id: string
  name: string
}

type ProductListingHookProps = {
  categories: FilterOption[]
  brands: FilterOption[]
  initialFilters: Partial<ProductSearchFilters>
  initialPage: number
}

export type ProductListingFilterChip = {
  key: string
  label: string
  clear: () => void
}

function buildUrlParams(filters: ProductSearchFilters, page: number) {
  const params = new URLSearchParams()

  if (filters.query.trim()) params.set("query", filters.query.trim())
  if (filters.categoryIds && filters.categoryIds.length > 0) {
    for (const categoryId of [...filters.categoryIds].sort()) {
      params.append("category", categoryId)
    }
  }
  if (filters.brandId) params.set("brand", filters.brandId)
  if (typeof filters.minPrice === "number") params.set("price_min", String(filters.minPrice))
  if (typeof filters.maxPrice === "number") params.set("price_max", String(filters.maxPrice))
  if (filters.sortBy !== "newest") params.set("sort", filters.sortBy)
  if (page > 1) params.set("page", String(page))

  return params
}

export default function useProductListing({
  categories,
  brands,
  initialFilters,
  initialPage,
}: ProductListingHookProps) {
  const router = useRouter()
  const pathname = usePathname()

  const search = useProductSearch({
    initialFilters,
    initialPage,
  })
  const { setFilter } = search

  const [visibleBrands, setVisibleBrands] = useState<FilterOption[]>(brands)
  const brandRequestIdRef = useRef(0)
  const lastWrittenUrlRef = useRef<string>('')
  const selectedCategoryIds = useMemo(() => search.filters.categoryIds ?? [], [search.filters.categoryIds])
  const selectedBrandId = search.filters.brandId

  const activeCategoryName =
    selectedCategoryIds.length === 1
      ? categories.find((category) => category.id === selectedCategoryIds[0])?.name
      : undefined
  const singleCategoryMode = !search.filters.query.trim() && selectedCategoryIds.length === 1
  const activeBrandName = brands.find((brand) => brand.id === selectedBrandId)?.name
  const title = search.filters.query.trim()
    ? `Resultados para “${search.filters.query.trim()}”`
    : activeCategoryName ?? activeBrandName ?? "Explora nuestro catálogo"

  const activeFilterChips: ProductListingFilterChip[] = [
    ...(search.filters.query.trim()
      ? (search.filters.categoryIds ?? []).map((cid) => ({
          key: `category-${cid}`,
          label: categories.find((c) => c.id === cid)?.name ?? "",
          clear: () => {
            const next = (search.filters.categoryIds ?? []).filter((c) => c !== cid)
            search.setFilter("categoryIds", next.length > 0 ? next : undefined)
          },
        }))
      : !singleCategoryMode && activeCategoryName
      ? [{ key: "category", label: activeCategoryName, clear: () => search.setFilter("categoryIds", undefined) }]
      : []),
    activeBrandName ? { key: "brand", label: activeBrandName, clear: () => search.setFilter("brandId", undefined) } : null,
    typeof search.filters.minPrice === "number" || typeof search.filters.maxPrice === "number"
      ? {
          key: "price",
          label: `$${search.filters.minPrice ?? 0} - $${search.filters.maxPrice ?? 250}`,
          clear: () => {
            search.setFilter("minPrice", undefined)
            search.setFilter("maxPrice", undefined)
          },
        }
      : null,
  ].filter((chip): chip is ProductListingFilterChip => Boolean(chip))

  useEffect(() => {
    const normalizedCurrent = buildUrlParams(search.filters, search.page).toString()
    const nextUrl = normalizedCurrent ? `${pathname}?${normalizedCurrent}` : pathname

    if (lastWrittenUrlRef.current === nextUrl) {
      return
    }

    lastWrittenUrlRef.current = nextUrl
    router.replace(nextUrl, { scroll: false })
  }, [pathname, router, search.filters, search.page])

  useEffect(() => {
    let cancelled = false
    const requestId = ++brandRequestIdRef.current

    const loadBrands = async () => {
      try {
        const nextBrands = await getBrandsForCategories(selectedCategoryIds)

        if (cancelled || requestId !== brandRequestIdRef.current) return

        const mappedBrands = nextBrands.map((brand) => ({ id: brand.id, name: brand.name }))
        setVisibleBrands(selectedCategoryIds.length > 0 ? mappedBrands : brands)

        if (selectedBrandId && !mappedBrands.some((brand) => brand.id === selectedBrandId)) {
          setFilter("brandId", undefined)
        }
      } catch {
        if (!cancelled && requestId === brandRequestIdRef.current) {
          setVisibleBrands(brands)
        }
      }
    }

    void loadBrands()

    return () => {
      cancelled = true
    }
  }, [brands, selectedBrandId, selectedCategoryIds, setFilter])

  return {
    search,
    visibleBrands,
    title,
    breadcrumbLabel: activeCategoryName ?? activeBrandName ?? "Catálogo",
    activeFilterChips,
  }
}