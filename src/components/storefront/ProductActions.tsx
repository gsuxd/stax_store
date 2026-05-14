'use client'

import { Heart, ShoppingCart, Zap } from 'lucide-react'
import AddToCartAction from './AddToCartModal'
import { useFavoritesStore } from '@/store/favoritesStore'
import { Database } from '@/types/database.types'
import { DynamicVariant } from './DynamicVariantSelector'

type Product = Database['public']['Tables']['product']['Row']

interface ProductActionsProps {
  product: Product
  selectedVariant: DynamicVariant | null
}

export default function ProductActions({ product, selectedVariant }: ProductActionsProps) {
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite)
  const isFavorite = useFavoritesStore((state) => state.items.some((item) => item.id === product.id))

  return (
    <div className="space-y-6">
      <div className="flex gap-3">
        <AddToCartAction
          product={product}
          label="Agregar al carrito"
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-(--primary) text-sm font-bold text-white shadow-sm transition-all hover:bg-(--primary-dark) disabled:cursor-not-allowed disabled:opacity-50 disabled:grayscale"
          icon={<ShoppingCart className="h-4 w-4" />}
          initialVariant={selectedVariant}
        />

        <button
          type="button"
          onClick={() => toggleFavorite(product)}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
          className={"flex h-12 w-12 items-center justify-center rounded-full border-2 transition-all " + (isFavorite 
              ? "border-(--primary) bg-(--primary-light) text-(--primary)" 
              : "border-(--border) bg-white text-[#4B5563] hover:border-(--primary) hover:text-(--primary)"
          )}
        >
          <Heart className={"h-5 w-5 " + (isFavorite ? "fill-current" : "")} />
        </button>
      </div>

      <button
        type="button"
        disabled={!selectedVariant}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-(--primary) bg-white text-sm font-bold text-(--primary) transition-all hover:bg-(--primary-light) disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed"
      >
        <Zap className="h-4 w-4" />
        Comprar ahora
      </button>

    </div>
  )
}
