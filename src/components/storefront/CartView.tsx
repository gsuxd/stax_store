'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { useCartStore } from '@/store/cartStore'
import useCurrencyDisplay from '@/hooks/useCurrencyDisplay'
import supabaseLoader from '@/lib/supabase/image-loader'

export default function CartView() {
  const items = useCartStore((state) => state.items)
  const removeItem = useCartStore((state) => state.removeItem)
  const updateQuantity = useCartStore((state) => state.updateQuantity)
  const { formatPrice } = useCurrencyDisplay()

  const subtotal = items.reduce((sum, item) => sum + Number(item.price_usd) * item.cartQuantity, 0)
  const iva = subtotal * 0.16
  const total = subtotal + iva

  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-6">
      <div className="mb-4 flex items-center gap-2 text-xs text-[#8A8A8A]">
        <Link href="/" className="font-semibold text-[#0047AB]">
          Inicio
        </Link>
        <span>›</span>
        <span>Mi Carrito</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-[#D3D3D3] bg-white p-4">
            <h1 style={{ fontFamily: 'var(--font-display)' }} className="text-2xl font-black text-[#1C1C1C]">Mi Carrito</h1>
            <span className="rounded-full bg-[#E8F4FB] px-3 py-1 text-xs font-bold text-[#0047AB]">
              {items.length} articulos
            </span>
          </div>

          {items.length === 0 ? (
            <div className="stx-hover-lift-sm rounded-2xl border border-dashed border-[#D3D3D3] bg-white p-10 text-center">
              <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F4F4] text-[#8A8A8A]">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-[#1C1C1C]">Tu carrito esta vacio</h2>
              <p className="mt-1 text-sm text-[#8A8A8A]">Agrega productos para comenzar tu compra.</p>
              <Link
                href="/"
                className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-[#0047AB] px-5 text-sm font-semibold text-white transition duration-200 hover:bg-[#191970] hover:shadow-[0_12px_24px_rgba(0,71,171,0.18)]"
              >
                Seguir comprando
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <article
                  key={item.cartLineId}
                  className="stx-hover-lift-sm grid gap-4 rounded-2xl border border-[#D3D3D3] bg-white p-4 sm:grid-cols-[80px_1fr_auto]"
                >
                  <div className="relative h-20 w-20 overflow-hidden rounded-xl bg-[#F4F4F4] text-[#9CA3AF]">
                    {item.image_url ? (
                      <Image
                        src={item.image_url}
                        alt={item.name}
                        fill
                        loader={supabaseLoader}
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <ShoppingBag className="h-8 w-8" />
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#0047AB]">{item.variantSku || item.sku}</p>
                    <h3 className="mt-1 text-sm font-semibold text-[#1C1C1C]">{item.name}</h3>
                    <p className="mt-1 text-sm font-black text-[#1C1C1C]">{formatPrice(Number(item.price_usd))}</p>
                  </div>

                  <div className="flex flex-col items-end gap-3">
                    <button
                      type="button"
                      onClick={() => removeItem(item.cartLineId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#8A8A8A] transition duration-200 hover:text-[#0047AB]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Eliminar
                    </button>

                    <div className="inline-flex items-center overflow-hidden rounded-xl border border-[#D3D3D3] bg-white">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartLineId, Math.max(1, item.cartQuantity - 1))}
                        className="inline-flex h-9 w-9 items-center justify-center text-[#4A4A4A] transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary)"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="inline-flex h-9 min-w-9 items-center justify-center px-2 text-sm font-bold text-[#1C1C1C]">
                        {item.cartQuantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartLineId, item.cartQuantity + 1)}
                        className="inline-flex h-9 w-9 items-center justify-center text-[#4A4A4A] transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary)"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="stx-hover-lift h-fit rounded-2xl border border-[#D3D3D3] bg-white p-5">
          <h2 style={{ fontFamily: 'var(--font-display)' }} className="text-xl font-black text-[#1C1C1C]">Resumen del pedido</h2>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between text-[#4A4A4A]">
              <span>Subtotal</span>
              <span className="font-semibold">{formatPrice(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-[#4A4A4A]">
              <span>Impuestos (IVA 16%)</span>
              <span className="font-semibold">{formatPrice(iva)}</span>
            </div>
            <div className="mt-2 border-t border-[#E8E8E8] pt-2">
              <div className="flex items-center justify-between text-[#1C1C1C]">
                <span className="font-bold">Total</span>
                <span className="text-lg font-black">{formatPrice(total)}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="stx-btn-primary mt-5 h-11 w-full text-sm"
            disabled={items.length === 0}
          >
            Continuar compra
          </button>
        </aside>
      </div>
    </section>
  )
}
