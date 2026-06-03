'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ShoppingCart, Phone, Mail, User, ChevronDown, ChevronUp, X, Clock, MessageCircle, ShoppingBag, Copy, Check } from 'lucide-react'
import { formatCurrency } from '@/lib/utils/formatters'
import { updateSavedCartStatus } from '@/actions/cart'
import AdminHeader from '@/components/ui/AdminHeader'

type SavedCartRow = {
  id: string
  customer_name: string | null
  customer_phone: string | null
  customer_email: string | null
  cart_data: any
  subtotal_usd: number
  iva_usd: number
  total_usd: number
  notes: string | null
  status: string
  created_at: string
  attended_at: string | null
}

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending: { label: 'Pendiente', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  cancelled: { label: 'Cancelado', color: 'bg-red-100 text-red-800 border-red-200' },
}

function shortId(id: string) {
  return `#${id.slice(0, 8).toUpperCase()}`
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Ahora'
  if (mins < 60) return `Hace ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `Hace ${hours}h`
  const days = Math.floor(hours / 24)
  return `Hace ${days}d`
}

export default function SavedCartsClient({ carts, whatsappNumber }: { carts: SavedCartRow[]; whatsappNumber?: string | null }) {
  const router = useRouter()
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const handleCancel = async (cartId: string) => {
    setUpdatingId(cartId)
    try {
      await updateSavedCartStatus(cartId, 'cancelled')
      router.refresh()
    } catch (err) {
      console.error(err)
    } finally {
      setUpdatingId(null)
    }
  }

  const handleCopyLink = (cart: SavedCartRow) => {
    const items = Array.isArray(cart.cart_data) ? cart.cart_data : []
    const itemsText = items.map((item: any) => `• ${item.quantity}x ${item.name} - ${formatCurrency(item.price_usd * item.quantity)}`).join('\n')

    const text = [
      `🛒 Pedido #${cart.id.slice(0, 8).toUpperCase()}`,
      cart.customer_name ? `Cliente: ${cart.customer_name}` : null,
      cart.customer_phone ? `Teléfono: ${cart.customer_phone}` : null,
      '',
      itemsText,
      '',
      `Total: ${formatCurrency(cart.total_usd)}`,
    ].filter(Boolean).join('\n')

    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(cart.id)
      setTimeout(() => setCopiedId(null), 2000)
    }).catch(() => {
      // fallback
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      setCopiedId(cart.id)
      setTimeout(() => setCopiedId(null), 2000)
    })
  }

  const openWhatsApp = (cart: SavedCartRow) => {
    const number = whatsappNumber
    if (!number) return

    const items = Array.isArray(cart.cart_data)
      ? cart.cart_data.map((item: any) => `• ${item.quantity}x ${item.name}`).join('\n')
      : ''

    const message = encodeURIComponent(
      `🛒 *Pedido ${shortId(cart.id)}*\n\n` +
      `*Cliente:* ${cart.customer_name || 'No indicado'}\n` +
      `*Teléfono:* ${cart.customer_phone || 'No indicado'}\n\n` +
      `*Productos:*\n${items}\n\n` +
      `*Total:* ${formatCurrency(cart.total_usd)}\n\n` +
      `_ID: ${cart.id}_`
    )

    window.open(`https://wa.me/${number}?text=${message}`, '_blank', 'noopener,noreferrer')
  }

  if (carts.length === 0) {
    return (
      <div className="p-6">
        <AdminHeader title="Carritos guardados" description="Pedidos enviados desde el storefront vía WhatsApp" />
        <div className="mt-8 flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#D3D3D3] bg-white py-16 text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F4F4F4] text-[#8A8A8A]">
            <ShoppingCart className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#1C1C1C]">No hay carritos pendientes</h2>
          <p className="mt-1 text-sm text-[#8A8A8A]">Los pedidos que los clientes envíen desde el storefront aparecerán aquí.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <AdminHeader title="Carritos guardados" description={`${carts.length} pedido${carts.length === 1 ? '' : 's'} pendiente${carts.length === 1 ? '' : 's'}`} />

      <div className="mt-6 space-y-3">
        {carts.map((cart) => {
          const items = Array.isArray(cart.cart_data) ? cart.cart_data : []
          const itemCount = items.reduce((sum: number, item: any) => sum + (item.quantity || 0), 0)
          const isExpanded = expandedId === cart.id

          return (
            <article
              key={cart.id}
              className="overflow-hidden rounded-2xl border border-[#D3D3D3] bg-white transition-shadow hover:shadow-[0_4px_16px_rgba(0,0,0,.08)]"
            >
              {/* Header */}
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? null : cart.id)}
                className="flex w-full items-center gap-4 p-4 text-left"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F4FB] text-[#0047AB]">
                  <ShoppingCart className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0047AB]">{shortId(cart.id)}</span>
                    <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                      Pendiente
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-[#8A8A8A]">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {timeAgo(cart.created_at)}
                    </span>
                    {cart.customer_name && (
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {cart.customer_name}
                      </span>
                    )}
                    <span className="font-semibold text-[#1C1C1C]">{itemCount} {itemCount === 1 ? 'artículo' : 'artículos'}</span>
                    <span className="font-bold text-[#1C1C1C]">{formatCurrency(cart.total_usd)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {cart.customer_phone && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); openWhatsApp(cart) }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#25D366]/10 text-[#25D366] transition hover:bg-[#25D366]/20"
                      title="Abrir en WhatsApp"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </button>
                  )}
                  {isExpanded ? <ChevronUp className="h-4 w-4 text-[#8A8A8A]" /> : <ChevronDown className="h-4 w-4 text-[#8A8A8A]" />}
                </div>
              </button>

              {/* Expanded detail */}
              {isExpanded && (
                <div className="border-t border-[#E8E8E8] px-4 py-4">
                  {/* Customer info */}
                  <div className="mb-4 grid gap-3 sm:grid-cols-3">
                    {cart.customer_name && (
                      <div className="flex items-center gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 text-sm">
                        <User className="h-4 w-4 shrink-0 text-[#8A8A8A]" />
                        <span className="font-medium text-[#1C1C1C]">{cart.customer_name}</span>
                      </div>
                    )}
                    {cart.customer_phone && (
                      <div className="flex items-center gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 text-sm">
                        <Phone className="h-4 w-4 shrink-0 text-[#8A8A8A]" />
                        <a href={`tel:${cart.customer_phone}`} className="font-medium text-[#0047AB] hover:underline">
                          {cart.customer_phone}
                        </a>
                      </div>
                    )}
                    {cart.customer_email && (
                      <div className="flex items-center gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 text-sm">
                        <Mail className="h-4 w-4 shrink-0 text-[#8A8A8A]" />
                        <span className="font-medium text-[#1C1C1C]">{cart.customer_email}</span>
                      </div>
                    )}
                  </div>

                  {/* Items table */}
                  <div className="overflow-hidden rounded-xl border border-[#E8E8E8]">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F8FAFC]">
                        <tr className="text-left text-xs font-semibold uppercase text-[#8A8A8A]">
                          <th className="px-3 py-2">Producto</th>
                          <th className="px-3 py-2">SKU</th>
                          <th className="px-3 py-2 text-center">Cant.</th>
                          <th className="px-3 py-2 text-right">Precio</th>
                          <th className="px-3 py-2 text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F4F4F4]">
                        {items.map((item: any, i: number) => (
                          <tr key={i} className="text-[#4A4A4A]">
                            <td className="px-3 py-2.5 font-medium text-[#1C1C1C]">{item.name}</td>
                            <td className="px-3 py-2.5 font-mono text-xs">{item.variant_sku || item.sku}</td>
                            <td className="px-3 py-2.5 text-center">{item.quantity}</td>
                            <td className="px-3 py-2.5 text-right">{formatCurrency(item.price_usd)}</td>
                            <td className="px-3 py-2.5 text-right font-semibold text-[#1C1C1C]">{formatCurrency(item.price_usd * item.quantity)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Totals */}
                  <div className="mt-4 flex flex-col items-end gap-1 text-sm">
                    <div className="flex gap-6 text-[#8A8A8A]">
                      <span>Subtotal</span>
                      <span className="font-medium">{formatCurrency(cart.subtotal_usd)}</span>
                    </div>
                    <div className="flex gap-6 text-[#8A8A8A]">
                      <span>IVA (16%)</span>
                      <span className="font-medium">{formatCurrency(cart.iva_usd)}</span>
                    </div>
                    <div className="mt-1 flex gap-6 border-t border-[#E8E8E8] pt-1 text-base">
                      <span className="font-bold text-[#1C1C1C]">Total</span>
                      <span className="font-black text-[#0047AB]">{formatCurrency(cart.total_usd)}</span>
                    </div>
                  </div>

                  {/* Notes */}
                  {cart.notes && (
                    <div className="mt-4 rounded-xl border border-[#E8E8E8] bg-[#FFFDF5] p-3">
                      <p className="text-xs font-semibold text-[#B45309]">Nota del cliente:</p>
                      <p className="mt-0.5 text-sm text-[#92400E]">{cart.notes}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E8E8] pt-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/sales/new?cartId=${cart.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0047AB] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#003380] hover:shadow-[0_6px_20px_rgba(0,71,171,0.3)]"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        Crear venta
                      </Link>

                      {cart.customer_phone && (
                        <button
                          type="button"
                          onClick={() => openWhatsApp(cart)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1da851] hover:shadow-[0_6px_24px_rgba(37,211,102,.28)]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyLink(cart)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D3D3D3] bg-white px-4 py-2 text-xs font-semibold text-[#4A4A4A] transition hover:border-[#0047AB] hover:text-[#0047AB]"
                      >
                        {copiedId === cart.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-green-600" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copiar pedido
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={updatingId === cart.id}
                        onClick={() => handleCancel(cart.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                      >
                        <X className="h-3 w-3" />
                        Cancelar
                      </button>
                    </div>

                    <span className="font-mono text-[10px] text-[#8A8A8A]">
                      ID: {cart.id}
                    </span>
                  </div>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}
