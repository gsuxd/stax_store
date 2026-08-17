'use client'

import { useState } from 'react'
import { Star, CheckCircle2 } from 'lucide-react'
import PriceDisplay from '@/components/storefront/PriceDisplay'
import DynamicVariantSelector, { DynamicVariant } from './DynamicVariantSelector'
import ProductActions from './ProductActions'
import { Database } from '@/types/database.types'

type Product = Database['public']['Tables']['product']['Row']
type Brand = Database['public']['Tables']['brand']['Row']

interface ProductInfoClientProps {
  product: Product
  brand: Brand | null
  variants: DynamicVariant[]
  promotion: Database['public']['Tables']['promotion']['Row'] | null
  // 1.4: si el producto entero está sin stock, ocultamos el botón Agregar.
  totalStock: number
}

export default function ProductInfoClient({ product, brand, variants, promotion, totalStock }: ProductInfoClientProps) {
  const [selectedVariant, setSelectedVariant] = useState<DynamicVariant | null>(
    variants.length > 0 ? null : { id: 'base', stock: 100, attributes: null, name: null, sku: null, price_adjustment: null }
  )

  // Calcular precio basado en ajuste de variante
  const variantPriceAdjustment = selectedVariant?.price_adjustment || 0
  const basePrice = Number(product.price_usd) + variantPriceAdjustment
  
  let currentPrice = basePrice
  let regularPrice = null
  let discountLabel = null

  if (promotion) {
    if (promotion.discount_type === 'percentage') {
      currentPrice = basePrice * (1 - promotion.discount_value / 100)
      regularPrice = basePrice
      discountLabel = `-${promotion.discount_value}% OFF`
    } else if (promotion.discount_type === 'fixed') {
      currentPrice = Math.max(0, basePrice - promotion.discount_value)
      regularPrice = basePrice
      discountLabel = `-$${promotion.discount_value} OFF`
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Header Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {brand && (
            <span className="rounded-full bg-(--primary-light) px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-(--primary)">
              {brand.name}
            </span>
          )}
          <span className="text-[10px] font-bold text-[#8A8A8A]">SKU: {selectedVariant?.sku || product.sku}</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-[#E8F8EE] px-3 py-1 text-[10px] font-bold text-[#27AE60]">
          <CheckCircle2 className="h-3 w-3" /> En stock
        </div>
      </div>

      <h1 style={{ fontFamily: 'var(--font-display)' }} className="text-3xl font-black leading-tight tracking-[-0.02em] text-[#111827]">
        {product.name}
      </h1>

      {/* Ratings & Sales */}
      <div className="flex items-center gap-3 divide-x divide-(--border) text-sm">
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-0.5 text-[#F5A623]">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="h-4 w-4 fill-current" />
            ))}
          </div>
          <span className="font-bold text-[#111827]">4.8</span>
          <span className="text-[#8A8A8A] font-medium">(312 reseñas)</span>
        </div>
        <div className="pl-3 font-medium text-[#8A8A8A]">
          <span className="font-bold text-[#111827]">+2,400</span> vendidos
        </div>
      </div>

      {/* Price Section */}
      <div className="rounded-3xl border border-(--border) p-6">
        <div className="flex flex-col gap-1">
          {regularPrice && (
            <span className="text-sm font-medium text-[#8A8A8A] line-through">
              Precio regular: ${regularPrice.toFixed(2)}
            </span>
          )}
          <div className="flex items-center gap-3">
            <PriceDisplay 
              priceUsd={currentPrice} 
              className="text-4xl font-black text-[#111827]" 
            />
            {discountLabel && (
              <span className="rounded-full bg-(--primary) px-2.5 py-0.5 text-xs font-black text-white">
                {discountLabel}
              </span>
            )}
          </div>
        </div>
        <p className="mt-4 flex items-center gap-2 text-xs font-medium text-[#4B5563]">
          Atención y cierre de compra vía WhatsApp con asesor en línea.
        </p>
      </div>

      {/* Selectors */}
      <DynamicVariantSelector 
        variants={variants} 
        onVariantSelect={setSelectedVariant} 
      />

      {/* Actions */}
      {totalStock <= 0 ? (
        <div className="rounded-3xl border border-[#D3D3D3] bg-[#F8FAFC] p-4 text-center">
          <p className="text-sm font-semibold text-[#4A4A4A]">Sin stock disponible</p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Avísame por WhatsApp cuando vuelva a haber unidades.
          </p>
        </div>
      ) : (
        <ProductActions
          product={product}
          selectedVariant={selectedVariant}
        />
      )}
    </div>
  )
}
