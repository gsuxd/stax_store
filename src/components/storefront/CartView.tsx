'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Minus, Plus, ShoppingBag, Trash2, Send, X, Loader2, Share2, AlertTriangle } from 'lucide-react'
import { useCartStore } from '@/store/cartStore'
import useCurrencyDisplay from '@/hooks/useCurrencyDisplay'
import supabaseLoader from '@/lib/supabase/image-loader'
import { saveCart, checkCartItemsStock } from '@/actions/cart'
import ShareCartClient from '@/components/storefront/ShareCartClient'

export default function CartView({ whatsappNumber }: { whatsappNumber?: string | null }) {
  const items = useCartStore((state) => state.items)
  const removeItem = useCartStore((state) => state.removeItem)
  const updateQuantity = useCartStore((state) => state.updateQuantity)
  const clearCart = useCartStore((state) => state.clearCart)
  const { formatPrice } = useCurrencyDisplay()

  // Estado del modal de checkout
  const [showCheckout, setShowCheckout] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')

  const validated = useRef(false)

  // Validar stock al montar y limpiar ítems agotados
  useEffect(() => {
    if (validated.current) return
    validated.current = true

    const run = async () => {
      const outOfStock = await checkCartItemsStock(items)
      if (outOfStock.length > 0) {
        for (const item of items) {
          if (item.variantId && outOfStock.includes(item.variantId)) {
            removeItem(item.cartLineId)
          }
        }
      }
    }
    run()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Estado de compartir carrito
  const [sharing, setSharing] = useState(false)
  const [shareError, setShareError] = useState<string | null>(null)
  const [stockError, setStockError] = useState<string | null>(null)
  const [shareData, setShareData] = useState<{
    id: string
    shareToken: string
    total_usd: number
    customer_name: string | null
  } | null>(null)

  const subtotal = items.reduce((sum, item) => sum + Number(item.price_usd) * item.cartQuantity, 0)
  const iva = subtotal * 0.16
  const total = subtotal + iva

  // Sin `useCallback` manual: React Compiler auto-memoiza donde importa.
  // Mantener el manual generaba conflicto entre los deps que declarábamos
  // y los que el compilador infiere (warning "memoization could not be
  // preserved").
  async function validateStock(): Promise<boolean> {
    const outOfStock = await checkCartItemsStock(items)
    if (outOfStock.length > 0) {
      for (const item of items) {
        if (item.variantId && outOfStock.includes(item.variantId)) {
          removeItem(item.cartLineId)
        }
      }
      setStockError('Algunos productos de tu carrito ya no están disponibles y fueron eliminados.')
      return false
    }
    return true
  }

  async function handleShareCart() {
    if (items.length === 0) return

    if (!(await validateStock())) return

    setSharing(true)
    setShareError(null)

    try {
      const cartItems = items.map((item) => ({
        product_id: item.id,
        variant_id: item.variantId ?? null,
        variant_sku: item.variantSku ?? null,
        name: item.name,
        sku: item.sku,
        price_usd: Number(item.price_usd),
        quantity: item.cartQuantity,
        image_url: item.image_url ?? null,
      }))

      const { id, shareToken } = await saveCart({
        items: cartItems,
        subtotal_usd: subtotal,
        iva_usd: iva,
        total_usd: total,
        customer_name: customerName.trim() || undefined,
        customer_phone: customerPhone.trim() || undefined,
      })

      setShareData({
        id,
        shareToken,
        total_usd: total,
        customer_name: customerName.trim() || null,
      })
      setSharing(false)
    } catch (err: any) {
      setShareError(err?.message ?? 'Error al generar el enlace. Intenta de nuevo.')
      setSharing(false)
    }
  }

  async function handleCheckout() {
    if (items.length === 0) return
    if (!whatsappNumber) {
      setError('El número de WhatsApp no está configurado. Contacta a soporte.')
      return
    }

    if (!(await validateStock())) {
      setSaving(false)
      return
    }

    setSaving(true)
    setError(null)

    try {
      const cartItems = items.map((item) => ({
        product_id: item.id,
        variant_id: item.variantId ?? null,
        variant_sku: item.variantSku ?? null,
        name: item.name,
        sku: item.sku,
        price_usd: Number(item.price_usd),
        quantity: item.cartQuantity,
        image_url: item.image_url ?? null,
      }))

      const { id } = await saveCart({
        items: cartItems,
        subtotal_usd: subtotal,
        iva_usd: iva,
        total_usd: total,
        customer_name: customerName.trim() || undefined,
        customer_phone: customerPhone.trim() || undefined,
      })

      clearCart()
      // Nota: `id` aquí es el UUID interno. El link público usa shareToken.

      // Construir mensaje de WhatsApp
      const itemsList = items
        .map((item) => `• ${item.cartQuantity}x ${item.name} (${formatPrice(Number(item.price_usd) * item.cartQuantity)})`)
        .join('\n')

      const message = encodeURIComponent(
        `🛒 *Nuevo pedido #${id.slice(0, 8)}*\n\n` +
        `*Cliente:* ${customerName.trim() || 'No indicado'}\n` +
        `*Teléfono:* ${customerPhone.trim() || 'No indicado'}\n\n` +
        `*Productos:*\n${itemsList}\n\n` +
        `*Subtotal:* ${formatPrice(subtotal)}\n` +
        `*IVA (16%):* ${formatPrice(iva)}\n` +
        `*Total:* ${formatPrice(total)}\n\n` +
        `_ID del carrito: ${id}_`
      )

      window.open(`https://wa.me/${whatsappNumber}?text=${message}`, '_blank', 'noopener,noreferrer')
    } catch (err: any) {
      setError(err?.message ?? 'Error al guardar el carrito. Intenta de nuevo.')
      setSaving(false)
    }
  }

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
        {/* Lista de productos */}
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-[#D3D3D3] bg-white p-4">
            <h1 style={{ fontFamily: 'var(--font-display)' }} className="text-2xl font-black text-[#1C1C1C]">Mi Carrito</h1>
            <span className="rounded-full bg-[#E8F4FB] px-3 py-1 text-xs font-bold text-[#0047AB]">
              {items.reduce((n, i) => n + i.cartQuantity, 0)} articulos
            </span>
          </div>

          {stockError && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>{stockError}</p>
            </div>
          )}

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

        {/* Resumen y botón de checkout */}
        <aside className="stx-hover-lift h-fit rounded-2xl border border-[#D3D3D3] bg-white p-5">
          <h2 style={{ fontFamily: 'var(--font-display)' }} className="text-xl font-black text-[#1C1C1C]">Resumen del pedido</h2>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between text-[#4A4A4A]">
              <span>Subtotal</span>
              <span className="font-semibold">{formatPrice(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-[#4A4A4A]">
                <span>IVA (16%)</span>
              <span className="font-semibold">{formatPrice(iva)}</span>
            </div>
            <div className="mt-2 border-t border-[#E8E8E8] pt-2">
              <div className="flex items-center justify-between text-[#1C1C1C]">
                <span className="font-bold">Total <span className="text-[10px] font-normal text-red-500">(IVA incl.)</span></span>
                <span className="text-lg font-black">{formatPrice(total)}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCheckout(true)}
            className="stx-btn-primary mt-5 flex h-11 w-full items-center justify-center gap-2 text-sm"
            disabled={items.length === 0}
          >
            Continuar compra
          </button>

          <button
            type="button"
            onClick={handleShareCart}
            disabled={sharing || items.length === 0}
            className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#D3D3D3] bg-white text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:text-[#0047AB] disabled:opacity-50"
          >
            {sharing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generando enlace…
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                Compartir carrito
              </>
            )}
          </button>

          <p className="mt-3 text-center text-[11px] leading-relaxed text-[#8A8A8A]">
            Serás redirigido a WhatsApp para coordinar el pago y envío con un asesor.
          </p>
        </aside>
      </div>

      {/* Panel de compartir carrito */}
      {shareData && (
        <div className="stx-modal-overlay">
          <div className="stx-modal max-w-md!">
            <div className="stx-modal-header">
              <h2 style={{ fontFamily: 'var(--font-display)' }} className="text-xl font-black text-[#1C1C1C]">
                ¡Carrito compartido!
              </h2>
              <button
                type="button"
                onClick={() => setShareData(null)}
                className="stx-modal-close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-4 text-sm text-[#8A8A8A]">
              Copia el enlace o compártelo directamente. Quien lo reciba podrá ver los productos y comprarlos.
            </p>

            {/* Link box */}
            <div className="flex items-center gap-2 rounded-xl border border-[#D3D3D3] bg-[#F8FAFC] px-3 py-2.5">
              <input
                type="text"
                readOnly
                value={`${typeof window !== 'undefined' ? window.location.origin : ''}/cart/share/${shareData.shareToken}`}
                className="flex-1 bg-transparent text-xs font-mono text-[#1C1C1C] outline-none"
                onFocus={(e) => e.target.select()}
              />
            </div>

            <ShareCartClient
              shareUrl={`${typeof window !== 'undefined' ? window.location.origin : ''}/cart/share/${shareData.shareToken}`}
              title={`Carrito compartido${shareData.customer_name ? ` de ${shareData.customer_name}` : ''}`}
              whatsappNumber={whatsappNumber ?? null}
              cart={shareData}
            />

            <button
              type="button"
              onClick={() => setShareData(null)}
              className="stx-btn-secondary mt-4 h-9 w-full rounded-xl text-xs font-semibold"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Error de compartir */}
      {shareError && (
        <div className="stx-modal-overlay">
          <div className="stx-modal max-w-sm!">
            <p className="text-sm font-semibold text-red-600">{shareError}</p>
            <button
              type="button"
              onClick={() => setShareError(null)}
              className="stx-btn-secondary mt-3 h-9 w-full rounded-xl text-xs font-semibold"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Modal de checkout */}
      {showCheckout && (
        <div className="stx-modal-overlay">
          <div className="stx-modal">
            <div className="stx-modal-header">
              <h2 style={{ fontFamily: 'var(--font-display)' }} className="text-xl font-black text-(--foreground)">
                Finalizar pedido
              </h2>
              <button
                type="button"
                onClick={() => setShowCheckout(false)}
                className="stx-modal-close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-4 text-sm text-(--text-2)">
              Deja tus datos de contacto y te atenderemos por WhatsApp para coordinar el pago y envío.
            </p>

            <div className="space-y-3">
              <div>
                <label htmlFor="checkout-name" className="mb-1 block text-xs font-semibold text-(--text-2)">
                  Nombre
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Tu nombre completo"
                  className="stx-input h-10 w-full rounded-xl px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="checkout-phone" className="mb-1 block text-xs font-semibold text-(--text-2)">
                  Teléfono
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Ej: 04141234567"
                  className="stx-input h-10 w-full rounded-xl px-3 text-sm"
                />
              </div>
            </div>

            {error && (
              <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">{error}</p>
            )}

            {/* Resumen con IVA */}
            <div className="mt-4 rounded-xl border border-(--bg-soft) bg-[#FAFAFA] px-4 py-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-(--text-2)">
                <span>Subtotal ({items.length} {items.length === 1 ? 'artículo' : 'artículos'})</span>
                <span className="font-semibold">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-(--text-2)">
              <span>IVA (16%)</span>
                <span className="font-semibold">{formatPrice(iva)}</span>
              </div>
              <div className="border-t border-(--bg-soft) pt-1.5 flex items-center justify-between text-xs font-bold text-(--foreground)">
                <span>Total</span>
                <span className="text-sm font-black">{formatPrice(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              disabled={saving}
              className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] text-sm font-bold text-white transition duration-200 hover:bg-[#1da851] hover:shadow-[0_6px_24px_rgba(37,211,102,.28)] disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando pedido…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Enviar pedido por WhatsApp
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowCheckout(false)}
              className="stx-btn-secondary mt-2 h-9 w-full rounded-xl text-xs font-semibold"
            >
              Cancelar y seguir comprando
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

