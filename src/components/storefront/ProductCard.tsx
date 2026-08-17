'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Heart, ShoppingBag, Star } from 'lucide-react'
import AddToCartAction from './AddToCartModal'
import { useFavoritesStore } from '@/store/favoritesStore'
import { Database } from '@/types/database.types'
import supabaseLoader from '@/lib/supabase/image-loader'
import useCurrencyDisplay from '@/hooks/useCurrencyDisplay'

type Product = Database['public']['Tables']['product']['Row']
type ProductWithComparePrice = Product & {
  compare_price_usd?: number | null
  original_price_usd?: number | null
}

interface ProductCardProps {
  product: Product
  // 1.3: si todos los variants del producto están sin stock, el caller pasa
  // este flag para mostrar el badge "Agotado" y deshabilitar el botón add.
  outOfStock?: boolean
}

export default function ProductCard({ product, outOfStock = false }: ProductCardProps) {
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite)
  const isFavorite = useFavoritesStore((state) => state.items.some((item) => item.id === product.id))
  const { formatPrice } = useCurrencyDisplay()

  const withOptionalPrice = product as ProductWithComparePrice
  const currentPrice = Number(product.price_usd)
  const originalPriceCandidate =
    withOptionalPrice.compare_price_usd ?? withOptionalPrice.original_price_usd ?? null

  const originalPrice =
    typeof originalPriceCandidate === 'number' && originalPriceCandidate > currentPrice
      ? originalPriceCandidate
      : null

  const discountPercentage =
    originalPrice && originalPrice > 0
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : null

  const hasImage = Boolean(product.image_url)

  return (
    <article className="stx-hover-lift group flex h-full flex-col overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-sm">
      <div className="relative aspect-square overflow-hidden bg-[#f3f4f6]">
        <Link href={`/product/${product.slug}`} className="absolute inset-0">
          {hasImage ? (
            <Image
              src={product.image_url as string}
              alt={product.name}
              fill
              loader={supabaseLoader}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition duration-300 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <ShoppingBag className="h-11 w-11 text-[#9ca3af]" />
            </div>
          )}
        </Link>
        {discountPercentage ? (
          <span className="absolute left-3 top-3 rounded-full bg-(--primary) px-2.5 py-1 text-[11px] font-bold text-white">
            -{discountPercentage}%
          </span>
        ) : null}
        {outOfStock ? (
          <span className="absolute left-3 top-3 mt-7 inline-flex items-center gap-1 rounded-full bg-[#111827] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            Agotado
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => toggleFavorite(product)}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
          className={`absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-sm transition duration-200 hover:scale-105 ${isFavorite ? 'text-(--primary)' : 'text-[#6b7280] hover:text-(--primary)'}`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#9ca3af]">{product.sku}</p>
        <Link href={`/product/${product.slug}`} className="mt-1 line-clamp-2 text-[15px] font-semibold leading-5 text-[#111827] transition duration-200 hover:text-[#0047AB]">
          {product.name}
        </Link>

        <div className="mt-2 inline-flex items-center gap-1 text-xs text-[#6b7280]">
          <span className="inline-flex text-[#F5A623]">
            <Star className="h-3.5 w-3.5 fill-current" />
            <Star className="h-3.5 w-3.5 fill-current" />
            <Star className="h-3.5 w-3.5 fill-current" />
            <Star className="h-3.5 w-3.5 fill-current" />
            <Star className="h-3.5 w-3.5 fill-current" />
          </span>
          <span>4.8</span>
        </div>

        <div className="mt-3">
          <div className="flex items-end gap-2">
            {originalPrice ? (
                <span className="text-sm text-[#9ca3af] line-through">{formatPrice(originalPrice)}</span>
              ) : null}
              <span className="text-xl font-black text-[#111827]">{formatPrice(currentPrice)}</span>
          </div>
          <p className="mt-0.5 text-[10px] text-[#8A8A8A]">No incluye IVA</p>
        </div>

        <AddToCartAction
          product={product}
          label={outOfStock ? 'Sin stock' : 'Agregar al carrito'}
          className={`mt-4 h-10 px-4 text-sm ${
            outOfStock
              ? 'cursor-not-allowed bg-slate-200 text-slate-500 hover:opacity-100'
              : 'stx-btn-primary'
          }`}
          disabled={outOfStock}
        />
      </div>
    </article>
  )
}
