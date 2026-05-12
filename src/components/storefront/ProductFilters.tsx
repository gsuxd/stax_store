"use client"

import { useMemo } from "react"
import { SlidersHorizontal } from "lucide-react"
import type { UseProductSearchResult } from "@/hooks/useProductSearch"

type FilterOption = {
  id: string
  name: string
}

type ProductFiltersProps = {
  categories: FilterOption[]
  brands: FilterOption[]
  search: Pick<
    UseProductSearchResult,
    "filters" | "setFilter" | "resetFilters"
  >
}

export default function ProductFilters({ categories, brands, search }: ProductFiltersProps) {
  const { filters, setFilter, resetFilters } = search

  const categoryOptions = useMemo(() => [{ id: "all", name: "Todas" }, ...categories], [categories])
  const brandOptions = useMemo(() => [{ id: "all", name: "Todas" }, ...brands], [brands])

  const priceMinLimit = 0
  const priceMaxLimit = 250

  const selectedCategoryIds = filters.categoryIds ?? []
  const isQueryMode = filters.query.trim() !== ""
  const singleCategoryMode = !isQueryMode && selectedCategoryIds.length === 1
  const selectedBrandId = filters.brandId ?? "all"
  const minPrice = typeof filters.minPrice === "number" ? filters.minPrice : priceMinLimit
  const maxPrice = typeof filters.maxPrice === "number" ? filters.maxPrice : priceMaxLimit

  const clampPrice = (value: number) => Math.min(priceMaxLimit, Math.max(priceMinLimit, value))

  const handleMinPriceChange = (nextValue: number) => {
    const normalizedMin = clampPrice(nextValue)
    setFilter("minPrice", normalizedMin)
    if (normalizedMin > maxPrice) {
      setFilter("maxPrice", normalizedMin)
    }
  }

  const handleMaxPriceChange = (nextValue: number) => {
    const normalizedMax = clampPrice(nextValue)
    setFilter("maxPrice", normalizedMax)
    if (normalizedMax < minPrice) {
      setFilter("minPrice", normalizedMax)
    }
  }

  const minTrackPercent = ((minPrice - priceMinLimit) / (priceMaxLimit - priceMinLimit)) * 100
  const maxTrackPercent = ((maxPrice - priceMinLimit) / (priceMaxLimit - priceMinLimit)) * 100

  return (
    <aside className="sticky top-4 h-max max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl border border-[#D3D3D3] bg-white p-4 shadow-[0_14px_40px_rgba(17,24,39,0.04)]">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h2 style={{ fontFamily: "var(--font-display)" }} className="inline-flex items-center gap-2 text-lg font-black text-[#1C1C1C]">
            <SlidersHorizontal className="h-4 w-4" /> Filtros
          </h2>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-[#0047AB] transition duration-200 hover:text-[#191970]"
          >
            Limpiar todo
          </button>
        </div>

        <div className="space-y-3 rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] px-4 py-5">
          <p className="text-sm font-bold text-[#1C1C1C]">Precio</p>
          <div className="relative h-10">
            <div className="absolute left-0 right-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[#d1d5db]" />
            <div
              className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-[#0047AB]"
              style={{ left: `${minTrackPercent}%`, right: `${100 - maxTrackPercent}%` }}
            />
            <input
              type="range"
              min={priceMinLimit}
              max={priceMaxLimit}
              step={1}
              value={minPrice}
              onChange={(event) => handleMinPriceChange(Number(event.target.value))}
              className="pointer-events-auto absolute inset-0 z-20 h-10 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[#0047AB] [&::-webkit-slider-thumb]:shadow-[0_6px_16px_rgba(0,71,171,0.28)]"
            />
            <input
              type="range"
              min={priceMinLimit}
              max={priceMaxLimit}
              step={1}
              value={maxPrice}
              onChange={(event) => handleMaxPriceChange(Number(event.target.value))}
              className="pointer-events-auto absolute inset-0 z-10 h-10 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[#0047AB] [&::-webkit-slider-thumb]:shadow-[0_6px_16px_rgba(0,71,171,0.28)]"
            />
          </div>
          <div className="flex items-center justify-between text-sm font-semibold text-[#1C1C1C]">
            <span>${minPrice}</span>
            <span>${maxPrice}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#8A8A8A]">Mínimo</span>
              <input
                type="number"
                min={priceMinLimit}
                max={priceMaxLimit}
                step="1"
                value={minPrice}
                onChange={(event) => handleMinPriceChange(Number(event.target.value))}
                placeholder="$0"
                className="h-11 w-full rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm text-[#1C1C1C] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#8A8A8A]">Máximo</span>
              <input
                type="number"
                min={priceMinLimit}
                max={priceMaxLimit}
                step="1"
                value={maxPrice}
                onChange={(event) => handleMaxPriceChange(Number(event.target.value))}
                placeholder="$250"
                className="h-11 w-full rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm text-[#1C1C1C] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
              />
            </label>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-bold text-[#1C1C1C]">Categoría</p>
          <div className="space-y-2">
            {singleCategoryMode ? (
              // show only the selected category title in single-category mode
              <div className="rounded-xl px-2 py-2 text-sm font-semibold text-[#1C1C1C]">
                {categories.find((c) => c.id === selectedCategoryIds[0])?.name}
              </div>
            ) : isQueryMode ? (
              // in query mode, show selected categories as removable chips
              <div className="flex flex-wrap gap-2">
                {(selectedCategoryIds.length > 0 ? selectedCategoryIds : []).map((cid) => {
                  const cat = categories.find((c) => c.id === cid)
                  if (!cat) return null
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => {
                        const next = selectedCategoryIds.filter((c) => c !== cid)
                        setFilter("categoryIds" as any, next.length > 0 ? next : undefined)
                      }}
                      className="inline-flex items-center gap-2 rounded-full border border-[#e0e7ff] bg-[#eef2ff] px-3 py-1 text-sm font-semibold text-[#1e40af]"
                    >
                      {cat.name}
                      <span aria-hidden>×</span>
                    </button>
                  )
                })}
              </div>
            ) : (
              // default: checkboxes to allow multiple selection
              categoryOptions.map((category) => (
                <label
                  key={category.id}
                  className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1 text-sm text-[#4A4A4A] transition duration-200 hover:bg-[#f8fafc] hover:text-[#0047AB]"
                >
                  <input
                    type="checkbox"
                    name="product-category"
                    checked={category.id === "all" ? selectedCategoryIds.length === 0 : selectedCategoryIds.includes(category.id)}
                    onChange={() => {
                      if (category.id === "all") {
                        setFilter("categoryIds" as any, undefined)
                        return
                      }

                      const next = new Set(selectedCategoryIds)
                      if (next.has(category.id)) {
                        next.delete(category.id)
                      } else {
                        next.add(category.id)
                      }

                      const arr = Array.from(next).sort()
                      setFilter("categoryIds" as any, arr.length > 0 ? arr : undefined)
                    }}
                    className="h-4 w-4 border-slate-300 text-[#0047AB] focus:ring-[#0047AB]"
                  />
                  <span>{category.name}</span>
                </label>
              ))
            )}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-bold text-[#1C1C1C]">Marca</p>
          <div className="space-y-2">
            {brandOptions.map((brand) => (
              <label
                key={brand.id}
                className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1 text-sm text-[#4A4A4A] transition duration-200 hover:bg-[#f8fafc] hover:text-[#0047AB]"
              >
                <input
                  type="radio"
                  name="product-brand"
                  checked={selectedBrandId === brand.id}
                  onChange={() => setFilter("brandId", brand.id === "all" ? undefined : brand.id)}
                  className="h-4 w-4 border-slate-300 text-[#0047AB] focus:ring-[#0047AB]"
                />
                <span>{brand.name}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </aside>
  )
}
