'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Heart, ShoppingBag, Star } from 'lucide-react'
import { useCartStore } from '@/store/cartStore'
import { Database } from '@/types/database.types'
import supabaseLoader from '@/lib/supabase/image-loader'

type Product = Database['public']['Tables']['product']['Row']
type ProductWithComparePrice = Product & {
  compare_price_usd?: number | null
  original_price_usd?: number | null
}

interface ProductCardProps {
  product: Product
}

function toCurrency(value: number) {
  return new Intl.NumberFormat('es-VE', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value)
}

export default function ProductCard({ product }: ProductCardProps) {
  const addItem = useCartStore((state) => state.addItem)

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
      <Link href={`/product/${product.slug}`} className="relative flex aspect-square items-center justify-center overflow-hidden bg-[#f3f4f6]">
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
          <ShoppingBag className="h-11 w-11 text-[#9ca3af]" />
        )}
        {discountPercentage ? (
          <span className="absolute left-3 top-3 rounded-full bg-(--primary) px-2.5 py-1 text-[11px] font-bold text-white">
            -{discountPercentage}%
          </span>
        ) : null}
        <button
          type="button"
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#6b7280] shadow-sm transition duration-200 hover:scale-105 hover:text-(--primary)"
          aria-label="Agregar a favoritos"
        >
          <Heart className="h-4 w-4" />
        </button>
      </Link>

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

        <div className="mt-3 flex items-end gap-2">
          {originalPrice ? (
            <span className="text-sm text-[#9ca3af] line-through">{toCurrency(originalPrice)}</span>
          ) : null}
          <span className="text-xl font-black text-[#111827]">{toCurrency(currentPrice)}</span>
        </div>

        <button
          type="button"
          onClick={() => addItem(product)}
          className="stx-btn-primary mt-4 h-10 px-4 text-sm"
        >
          Agregar al carrito
        </button>
      </div>
    </article>
  )
}
