"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import ProductCard from "@/components/storefront/ProductCard"
import type { ProductCardData } from "@/actions/search"

type ProductGridProps = {
  products: ProductCardData[]
  totalCount: number
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

function buildPageWindow(currentPage: number, totalPages: number, windowSize = 5) {
  if (totalPages <= windowSize) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const halfWindow = Math.floor(windowSize / 2)
  let startPage = Math.max(1, currentPage - halfWindow)
  let endPage = startPage + windowSize - 1

  if (endPage > totalPages) {
    endPage = totalPages
    startPage = Math.max(1, endPage - windowSize + 1)
  }

  return Array.from({ length: endPage - startPage + 1 }, (_, index) => startPage + index)
}

function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: Pick<ProductGridProps, "currentPage" | "totalPages" | "onPageChange">) {
  if (totalPages <= 1) {
    return null
  }

  const visiblePages = buildPageWindow(currentPage, totalPages, 5)
  const firstVisiblePage = visiblePages[0]
  const lastVisiblePage = visiblePages[visiblePages.length - 1]

  return (
    <nav className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-between" aria-label="Paginación de productos">
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D3D3D3] bg-white px-4 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB] disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
      >
        <ChevronLeft className="h-4 w-4" />
        Anterior
      </button>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {firstVisiblePage > 1 ? (
          <>
            <button
              type="button"
              onClick={() => onPageChange(1)}
              className="inline-flex h-10 min-w-10 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white px-3 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:text-[#0047AB]"
            >
              1
            </button>
            {firstVisiblePage > 2 ? (
              <span className="px-1 text-sm text-slate-400">…</span>
            ) : null}
          </>
        ) : null}

        {visiblePages.map((page) => {
          const isActive = page === currentPage

          return (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex h-10 min-w-10 items-center justify-center rounded-xl border px-3 text-sm font-semibold transition duration-200 ${
                isActive
                  ? "border-[#0047AB] bg-[#0047AB] text-white shadow-[0_10px_24px_rgba(0,71,171,0.18)]"
                  : "border-[#D3D3D3] bg-white text-[#4A4A4A] hover:border-[#0047AB] hover:text-[#0047AB]"
              }`}
            >
              {page}
            </button>
          )
        })}

        {lastVisiblePage < totalPages ? (
          <>
            {lastVisiblePage < totalPages - 1 ? (
              <span className="px-1 text-sm text-slate-400">…</span>
            ) : null}
            <button
              type="button"
              onClick={() => onPageChange(totalPages)}
              className="inline-flex h-10 min-w-10 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white px-3 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:text-[#0047AB]"
            >
              {totalPages}
            </button>
          </>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D3D3D3] bg-white px-4 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB] disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
      >
        Siguiente
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  )
}

export default function ProductGrid({
  products,
  totalCount,
  currentPage,
  totalPages,
  onPageChange,
}: ProductGridProps) {
  if (totalCount === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center text-sm text-[#6b7280] shadow-[0_14px_40px_rgba(17,24,39,0.04)]">
        No se encontraron productos
      </div>
    )
  }

  return (
    <section>
      <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product) => {
          const productForCard = {
            ...product,
            sku: product.slug,
          }

          return <ProductCard key={product.id} product={productForCard as never} />
        })}
      </div>

      <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />
    </section>
  )
}