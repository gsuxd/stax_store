'use client'

import { useState, useEffect } from 'react'
import { Heart, Minus, Plus, ShoppingCart, Zap, AlertTriangle } from 'lucide-react'
import { useCartStore } from '@/store/cartStore'
import { useFavoritesStore } from '@/store/favoritesStore'
import { Database } from '@/types/database.types'
import { DynamicVariant } from './DynamicVariantSelector'

type Product = Database['public']['Tables']['product']['Row']

interface ProductActionsProps {
  product: Product
  selectedVariant: DynamicVariant | null
}

export default function ProductActions({ product, selectedVariant }: ProductActionsProps) {
  const [qty, setQty] = useState(1)
  const addItem = useCartStore((state) => state.addItem)
  const updateQuantity = useCartStore((state) => state.updateQuantity)
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite)
  const isFavorite = useFavoritesStore((state) => state.items.some((item) => item.id === product.id))

  const cartLineId = selectedVariant ? (selectedVariant.id !== 'base' ? selectedVariant.id : product.id) : null
  const existingCartQuantity = useCartStore((state) =>
    cartLineId ? state.items.find((item) => item.cartLineId === cartLineId)?.cartQuantity ?? null : null
  )

  const currentStock = selectedVariant ? selectedVariant.stock : 0
  const isOutOfStock = selectedVariant ? selectedVariant.stock <= 0 : true
  const isLowStock = currentStock > 0 && currentStock <= 5
  const isAlreadyInCart = existingCartQuantity !== null

  useEffect(() => {
    if (existingCartQuantity !== null) {
      setQty(existingCartQuantity)
      return
    }

    if (selectedVariant) {
      if (qty > currentStock && currentStock > 0) {
        setQty(currentStock)
      } else if (isOutOfStock && qty !== 1) {
        setQty(1)
      }
    } else if (qty !== 1) {
      setQty(1)
    }
    // We intentionally exclude 'qty' from dependencies to avoid cascading renders.
    // The adjustment only needs to happen when the selected cart line or its stock changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingCartQuantity, selectedVariant?.id, currentStock, isOutOfStock])

  const handleQuantityChange = (nextQty: number) => {
    const clampedQty = Math.max(1, Math.min(nextQty, currentStock || nextQty))
    setQty(clampedQty)

    if (cartLineId && isAlreadyInCart) {
      updateQuantity(cartLineId, clampedQty)
    }
  }

  const handleAddCart = () => {
    if (selectedVariant && !isOutOfStock && !isAlreadyInCart) {
      addItem(product, qty, selectedVariant.id !== 'base' ? selectedVariant : null)
      // Opcional: feedback visual de éxito
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        {/* Quantity Selector */}
        <div className="inline-flex items-center overflow-hidden rounded-2xl border-2 border-(--border) bg-white">
          <button
            type="button"
            disabled={isOutOfStock || qty <= 1}
            onClick={() => handleQuantityChange(qty - 1)}
            className="inline-flex h-11 w-11 items-center justify-center text-[#4A4A4A] transition-colors hover:bg-[#F9FAFB] disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="inline-flex h-11 min-w-12 items-center justify-center px-2 text-sm font-black text-[#111827]">
            {isOutOfStock ? 0 : qty}
          </span>
          <button
            type="button"
            disabled={isOutOfStock || qty >= currentStock}
            onClick={() => handleQuantityChange(qty + 1)}
            className="inline-flex h-11 w-11 items-center justify-center text-[#4A4A4A] transition-colors hover:bg-[#F9FAFB] disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Stock Status */}
        {selectedVariant && (
          <div className="flex items-center gap-1.5 text-xs font-bold">
            {isOutOfStock ? (
              <span className="text-[#EF4444] bg-[#FEE2E2] px-2 py-1 rounded-md">Agotado</span>
            ) : isLowStock ? (
              <span className="flex items-center gap-1.5 text-[#F59E0B]">
                <AlertTriangle className="h-4 w-4" />
                Solo quedan {currentStock} unidades
              </span>
            ) : (
              <span className="text-[#10B981] bg-[#E1FCEF] px-2 py-1 rounded-md">Disponible</span>
            )}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          disabled={!selectedVariant || isOutOfStock || isAlreadyInCart}
          onClick={handleAddCart}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-(--primary) text-sm font-bold text-white shadow-sm transition-all hover:bg-(--primary-dark) disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed"
        >
          <ShoppingCart className="h-4 w-4" />
          {isAlreadyInCart ? 'Ya en el carrito' : 'Agregar al carrito'}
        </button>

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
        disabled={!selectedVariant || isOutOfStock || isAlreadyInCart}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-(--primary) bg-white text-sm font-bold text-(--primary) transition-all hover:bg-(--primary-light) disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed"
      >
        <Zap className="h-4 w-4" />
        Comprar ahora
      </button>
    </div>
  )
}
