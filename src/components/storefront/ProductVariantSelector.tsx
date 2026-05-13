'use client'

import { useState, useEffect, useMemo } from 'react'
import { Ruler } from 'lucide-react'

export type VariantType = {
  id: string
  name?: string | null
  size?: string | null
  color?: string | null
  color_code?: string | null // Para el círculo de color
  stock: number
  price_adjustment?: number | null
}

type ProductVariantSelectorProps = {
  variants: VariantType[]
  onVariantSelect: (variant: VariantType | null) => void
}

export default function ProductVariantSelector({
  variants,
  onVariantSelect,
}: ProductVariantSelectorProps) {
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [selectedColor, setSelectedColor] = useState<string | null>(null)

  const sizes = useMemo(() => {
    const allSizes = variants.map((v) => v.size).filter((s): s is string => Boolean(s))
    return Array.from(new Set(allSizes))
  }, [variants])

  const colors = useMemo(() => {
    const colorMap = new Map<string, { name: string; code?: string }>()
    variants.forEach((v) => {
      if (v.color) {
        colorMap.set(v.color, { name: v.color, code: v.color_code || undefined })
      }
    })
    return Array.from(colorMap.values())
  }, [variants])

  const isSizeAvailable = (size: string) => {
    if (!selectedColor) return variants.some((v) => v.size === size && v.stock > 0)
    return variants.some((v) => v.size === size && v.color === selectedColor && v.stock > 0)
  }

  const isColorAvailable = (color: string) => {
    if (!selectedSize) return variants.some((v) => v.color === color && v.stock > 0)
    return variants.some((v) => v.size === selectedSize && v.color === color && v.stock > 0)
  }

  useEffect(() => {
    const needsSize = sizes.length > 0
    const needsColor = colors.length > 0
    let isComplete = true
    if (needsSize && !selectedSize) isComplete = false
    if (needsColor && !selectedColor) isComplete = false

    if (isComplete) {
      const match = variants.find(
        (v) =>
          (!needsSize || v.size === selectedSize) &&
          (!needsColor || v.color === selectedColor) &&
          v.stock > 0
      )
      onVariantSelect(match || null)
    } else {
      onVariantSelect(null)
    }
  }, [selectedSize, selectedColor, sizes.length, colors.length, variants, onVariantSelect])

  if (variants.length === 0) return null

  return (
    <div className="space-y-6">
      {/* Color Selector */}
      {colors.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm font-bold text-[#111827]">
            Color: <span className="font-normal text-[#6B7280]">{selectedColor || 'Seleccionar'}</span>
          </p>
          <div className="flex flex-wrap gap-4">
            {colors.map((color) => {
              const isSelected = selectedColor === color.name
              const isAvailable = isColorAvailable(color.name)
              
              return (
                <button
                  key={color.name}
                  type="button"
                  disabled={!isAvailable && !isSelected}
                  onClick={() => setSelectedColor(isSelected ? null : color.name)}
                  className={"group flex flex-col items-center gap-1.5 " +(
                    !isAvailable && !isSelected && "cursor-not-allowed"
                  )}
                >
                  <div 
                    className={"h-10 w-10 rounded-full border-2 p-0.5 transition-all relative " + (isSelected ? "border-(--primary) " : "border-transparent ") + (!isAvailable && !isSelected && "opacity-40 grayscale")}
                  >
                    <div 
                      className="h-full w-full rounded-full border border-black/5"
                      style={{ backgroundColor: color.code || '#CCC' }}
                    />
                    {!isAvailable && !isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="h-px w-[80%] -rotate-45 bg-[#8A8A8A]" />
                      </div>
                    )}
                  </div>
                  <span className={"text-[10px] font-medium transition-colors " + (
                    isSelected ? "text-(--primary)" : "text-[#8A8A8A]"
                  )}>
                    {color.name}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Size Selector */}
      {sizes.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-[#111827]">
              Talla: <span className="font-normal text-[#6B7280]">{selectedSize || 'Seleccionar'}</span>
            </p>
            <button className="flex items-center gap-1.5 text-xs font-bold text-(--primary) hover:underline">
              <Ruler className="h-3.5 w-3.5" />
              Guía de tallas
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const isSelected = selectedSize === size
              const isAvailable = isSizeAvailable(size)

              return (
                <button
                  key={size}
                  type="button"
                  disabled={!isAvailable && !isSelected}
                  onClick={() => setSelectedSize(isSelected ? null : size)}
                  className={"inline-flex min-w-14 items-center justify-center rounded-xl border-2 px-4 py-2 text-sm font-bold transition-all " + (isSelected 
                      ? "border-(--primary) bg-(--primary) text-white" 
                      : isAvailable 
                        ? "border-(--border) bg-white text-[#4B5563] hover:border-(--primary) hover:text-(--primary)"
                        : "cursor-not-allowed border-(--border) bg-[#F9FAFB] text-[#D1D5DB] relative overflow-hidden before:absolute before:left-[-10%] before:top-1/2 before:h-px before:w-[120%] before:-rotate-25 before:bg-[#D1D5DB]"
                  )}
                >
                  {size}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
