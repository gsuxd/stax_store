'use client'

import Link from 'next/link'
import { Heart, Minus, Plus, ShoppingCart, Zap } from 'lucide-react'
import { useState } from 'react'
import { useCartStore } from '@/store/cartStore'
import { Database } from '@/types/database.types'

type Product = Database['public']['Tables']['product']['Row']

interface ProductActionsProps {
  product: Product
}

export default function ProductActions({ product }: ProductActionsProps) {
  const [qty, setQty] = useState(1)
  const [liked, setLiked] = useState(false)
  const addItem = useCartStore((state) => state.addItem)

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center overflow-hidden rounded-xl border border-[#D3D3D3] bg-white">
          <button
            type="button"
            onClick={() => setQty((prev) => Math.max(1, prev - 1))}
            className="inline-flex h-10 w-10 items-center justify-center text-[#4A4A4A] transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary)"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="inline-flex h-10 min-w-10 items-center justify-center px-3 text-sm font-bold text-[#1C1C1C]">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((prev) => Math.min(10, prev + 1))}
            className="inline-flex h-10 w-10 items-center justify-center text-[#4A4A4A] transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary)"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            addItem(product, qty)
            setQty(1)
          }}
          className="stx-btn-primary h-11 gap-2 px-5 text-sm"
        >
          <ShoppingCart className="h-4 w-4" /> Agregar al carrito
        </button>

        <button
          type="button"
          onClick={() => setLiked((prev) => !prev)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D3D3D3] bg-white text-[#4A4A4A] transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary)"
        >
          <Heart className={`h-4 w-4 ${liked ? 'fill-current text-[#0047AB]' : ''}`} />
        </button>
      </div>

      <Link
        href="/cart"
        className="stx-hover-chip mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#0047AB] bg-white px-5 text-sm font-semibold text-(--primary)"
      >
        <Zap className="h-4 w-4" /> Comprar ahora
      </Link>
    </>
  )
}
