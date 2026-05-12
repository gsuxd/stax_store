"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import useProductSearch, {
  type ProductSearchFilters,
} from "@/hooks/useProductSearch"
import ProductFilters from "@/components/storefront/ProductFilters"
import ProductGrid from "@/components/storefront/ProductGrid"
import { getBrandsForCategories } from "@/actions/search"

type FilterOption = {
  id: string
  name: string
}

type ProductListingClientProps = {
  categories: FilterOption[]
  brands: FilterOption[]
  initialFilters: Partial<ProductSearchFilters>
  initialPage: number
}

function buildUrlParams(filters: ProductSearchFilters, page: number) {
  const params = new URLSearchParams()

  if (filters.query.trim()) params.set("query", filters.query.trim())
  if (filters.categoryIds && filters.categoryIds.length > 0) {
    // append multiple category params in deterministic order
    for (const c of [...filters.categoryIds].slice().sort()) {
      params.append("category", c)
    }
  }
  if (filters.brandId) params.set("brand", filters.brandId)
  if (typeof filters.minPrice === "number") params.set("price_min", String(filters.minPrice))
  if (typeof filters.maxPrice === "number") params.set("price_max", String(filters.maxPrice))
  if (filters.sortBy !== "relevance") params.set("sort", filters.sortBy)
  if (page > 1) params.set("page", String(page))

  return params
}

export default function ProductListingClient({
  categories,
  brands,
  initialFilters,
  initialPage,
}: ProductListingClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const search = useProductSearch({
    initialFilters,
    initialPage,
  })
  const { setFilter, replaceState } = search

  const lastWrittenUrlRef = useRef<string | null>(null)
  const [visibleBrands, setVisibleBrands] = useState<FilterOption[]>(brands)
  const brandRequestIdRef = useRef(0)
  const selectedCategoryIds = useMemo(() => search.filters.categoryIds ?? [], [search.filters.categoryIds])
  const selectedBrandId = search.filters.brandId

  const parsedUrlState = useMemo(() => {
    const query = searchParams.get("query") ?? ""
    const categoryParams = searchParams.getAll("category")
    const categoryIds = categoryParams.length > 0 ? categoryParams.slice().sort() : undefined
    const brandId = searchParams.get("brand") ?? undefined
    const minPriceParam = searchParams.get("price_min")
    const maxPriceParam = searchParams.get("price_max")
    const minPrice = minPriceParam == null || minPriceParam.trim() === "" ? undefined : Number(minPriceParam)
    const maxPrice = maxPriceParam == null || maxPriceParam.trim() === "" ? undefined : Number(maxPriceParam)
    const sortBy = searchParams.get("sort")
    const page = Number(searchParams.get("page") ?? "1")

    return {
      filters: {
        query,
        categoryIds,
        brandId,
        minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
        maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
        sortBy:
          sortBy === "price_asc" || sortBy === "price_desc" || sortBy === "newest"
            ? sortBy
            : "relevance",
      } satisfies Partial<ProductSearchFilters>,
      page: Number.isFinite(page) && page > 0 ? Math.floor(page) : 1,
    }
  }, [searchParams])

  const browserUrlKey = useMemo(
    () => buildUrlParams(parsedUrlState.filters as ProductSearchFilters, parsedUrlState.page).toString(),
    [parsedUrlState],
  )
  const currentStateKey = useMemo(
    () => buildUrlParams(search.filters, search.page).toString(),
    [search.filters, search.page],
  )

  const activeCategoryName =
    selectedCategoryIds.length === 1
      ? categories.find((category) => category.id === selectedCategoryIds[0])?.name
      : undefined
  const singleCategoryMode = !search.filters.query.trim() && selectedCategoryIds.length === 1
  const activeBrandName = brands.find((brand) => brand.id === selectedBrandId)?.name
  const title = search.filters.query.trim()
    ? `Resultados para “${search.filters.query.trim()}”`
    : activeCategoryName ?? activeBrandName ?? "Explora nuestro catálogo"

  const activeFilterChips = [
    // if query search show category chips for all selected categories
    ...(search.filters.query.trim()
      ? (search.filters.categoryIds ?? []).map((cid) => ({
          key: `category-${cid}`,
          label: categories.find((c) => c.id === cid)?.name ?? "",
          clear: () => {
            // remove this category from selected list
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
  ].filter((chip): chip is { key: string; label: string; clear: () => void } => Boolean(chip))

  useEffect(() => {
    if (lastWrittenUrlRef.current !== null && lastWrittenUrlRef.current !== browserUrlKey) {
      return
    }

    const normalizedCurrent = currentStateKey
    const nextUrl = normalizedCurrent ? `${pathname}?${normalizedCurrent}` : pathname

    if (lastWrittenUrlRef.current === nextUrl) return

    lastWrittenUrlRef.current = nextUrl
    router.replace(nextUrl, { scroll: false })
  }, [browserUrlKey, currentStateKey, pathname, router])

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

  useEffect(() => {
    const parsedUrl = browserUrlKey

    if (parsedUrl === currentStateKey) return
    if (lastWrittenUrlRef.current === (parsedUrl ? `${pathname}?${parsedUrl}` : pathname)) return

    lastWrittenUrlRef.current = parsedUrl ? `${pathname}?${parsedUrl}` : pathname
    replaceState(parsedUrlState.filters, parsedUrlState.page)
  }, [browserUrlKey, currentStateKey, parsedUrlState.filters, parsedUrlState.page, pathname, replaceState])

  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-6">
      <div className="mb-4 flex items-center gap-2 text-xs text-[#8A8A8A]">
        <Link href="/" className="font-semibold text-[#0047AB]">
          Inicio
        </Link>
        <span>›</span>
        <span>{activeCategoryName ?? activeBrandName ?? "Catálogo"}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <ProductFilters categories={categories} brands={visibleBrands} search={search} />

        <div className="space-y-4">
          {activeFilterChips.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-2 rounded-full border border-[#87ceeb] bg-[#87ceeb]/30 px-3 py-1.5 text-sm font-semibold text-[#0047AB] transition hover:bg-[#87ceeb]/45"
                >
                  {chip.label}
                  <span aria-hidden>×</span>
                </button>
              ))}
            </div>
          ) : null}

          <div className="space-y-1">
            <h1 style={{ fontFamily: "var(--font-display)" }} className="text-[1.8rem] font-black tracking-[-0.04em] text-[#1C1C1C]">
              {title}
            </h1>
            <p className="text-sm text-[#8A8A8A]">
              <strong>{search.totalCount}</strong> resultados{search.filters.query.trim() ? ` para “${search.filters.query.trim()}”` : ''}
            </p>
          </div>

          <ProductGrid
            products={search.products}
            totalCount={search.totalCount}
            currentPage={search.page}
            totalPages={Math.max(1, Math.ceil(search.totalCount / search.filters.limit))}
            onPageChange={search.goToPage}
          />
        </div>
      </div>
    </section>
  )
}
