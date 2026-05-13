"use client"

import Link from "next/link"
import type { ProductSearchFilters } from "@/hooks/useProductSearch"
import useProductListing from "@/hooks/useProductListing"
import ProductFilters from "@/components/storefront/ProductFilters"
import ProductGrid from "@/components/storefront/ProductGrid"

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

export default function ProductListingClient({
  categories,
  brands,
  initialFilters,
  initialPage,
}: ProductListingClientProps) {
  const { search, visibleBrands, title, breadcrumbLabel, activeFilterChips } = useProductListing({
    categories,
    brands,
    initialFilters,
    initialPage,
  })

  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-6">
      <div className="mb-4 flex items-center gap-2 text-xs text-[#8A8A8A]">
        <Link href="/" className="font-semibold text-[#0047AB]">
          Inicio
        </Link>
        <span>›</span>
        <span>{breadcrumbLabel}</span>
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
              <strong>{search.totalCount}</strong> resultados{search.filters.query.trim() ? ` para “${search.filters.query.trim()}”` : ""}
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
