'use client'

import { useState, useMemo } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { Eye, Search, X } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils/formatters'
import StatusBadge from '@/components/ui/StatusBadge'
import { DELIVERY_ENABLED } from '@/lib/feature-flags'

type SaleItem = {
  id: string
  quantity: number
  unit_price_usd: number
  product: { name: string; image_url: string | null } | null
  product_variant: { name: string | null; sku: string | null; attributes: Record<string, string> | null } | null
}

type Sale = {
  id: string
  created_at: string | null
  final_total_usd: number
  subtotal_usd: number
  currency_paid: string | null
  exchange_rate_snapshot: number | null
  payment_reference: string | null
  status: string | null
  custom_discount_usd: number | null
  promotion_discount_usd: number | null
  sale_item: SaleItem[]
}

function shortId(id: string) {
  return `#${id.slice(0, 8).toUpperCase()}`
}

function parseAttributes(attrs: Record<string, string> | null): string {
  if (!attrs || Object.keys(attrs).length === 0) return ''
  return Object.entries(attrs).map(([k, v]) => `${k}: ${v}`).join(' · ')
}

const STATUS_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'pagado', label: 'Pagado' },
  { value: 'enviado', label: 'Enviado' },
  // 'listo_para_recoger' implica pickup (método de entrega); se oculta
  // cuando DELIVERY_ENABLED es false.
  ...(DELIVERY_ENABLED ? [{ value: 'listo_para_recoger' as const, label: 'Listo para recoger' }] : []),
  { value: 'completado', label: 'Completado' },
  { value: 'cancelado', label: 'Cancelado' },
]

export default function OrdersClient({ sales }: { sales: Sale[] }) {
  const [statusFilter, setStatusFilter] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)

  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {
      if (statusFilter && sale.status !== statusFilter) return false
      if (searchTerm) {
        const term = searchTerm.toLowerCase()
        const idMatch = sale.id.toLowerCase().includes(term)
        const itemMatch = sale.sale_item?.some((item) =>
          item.product?.name.toLowerCase().includes(term)
        )
        if (!idMatch && !itemMatch) return false
      }
      return true
    })
  }, [sales, statusFilter, searchTerm])

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#D3D3D3] bg-white p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8A8A]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por ID o producto..."
            className="h-10 w-full rounded-xl border border-[#d3d3d3] bg-[#f8fafc] pl-9 pr-3 text-sm text-[#1C1C1C] outline-none transition focus:border-[#0047AB] focus:ring-2 focus:ring-[#0047AB]/20"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#d3d3d3] bg-white px-3 text-sm text-[#1C1C1C] outline-none transition focus:border-[#0047AB] focus:ring-2 focus:ring-[#0047AB]/20"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* Orders list */}
      {filteredSales.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#D3D3D3] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#111827]">
            {sales.length === 0 ? 'No has realizado pedidos aún' : 'No se encontraron pedidos con esos filtros'}
          </p>
          <p className="text-xs text-[#6b7280]">
            {sales.length === 0 ? 'Los pedidos que realices aparecerán aquí.' : 'Intenta con otros filtros.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSales.map((sale) => (
            <div
              key={sale.id}
              className="stx-hover-lift-sm rounded-2xl border border-[#D3D3D3] bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#111827]">{shortId(sale.id)}</span>
                  <StatusBadge status={sale.status} type="sale" />
                </div>
                <span className="text-xs text-[#8A8A8A]">{sale.created_at ? formatDate(sale.created_at) : '—'}</span>
              </div>

              <div className="space-y-2">
                {sale.sale_item?.slice(0, 3).map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F4F4F4]">
                      {item.product?.image_url ? (
                        <Image src={item.product.image_url} alt={item.product.name} fill sizes="40px" className="object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#9CA3AF] text-xs">📦</div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#1C1C1C]">{item.product?.name ?? 'Producto'}</p>
                      <p className="text-xs text-[#8A8A8A]">
                        {item.quantity} × {formatCurrency(item.unit_price_usd)}
                        {item.product_variant?.name ? ` · ${item.product_variant.name}` : ''}
                      </p>
                    </div>
                  </div>
                ))}
                {sale.sale_item && sale.sale_item.length > 3 && (
                  <p className="text-xs text-[#8A8A8A]">+{sale.sale_item.length - 3} productos más</p>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[#F4F4F4] pt-3">
                <p className="text-sm font-black text-[#111827]">{formatCurrency(sale.final_total_usd)}</p>
                <button
                  type="button"
                  onClick={() => setSelectedSale(sale)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0047AB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#003380]"
                >
                  <Eye className="h-3.5 w-3.5" /> Ver detalle
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selectedSale && typeof document !== 'undefined'
        ? createPortal(
            <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 backdrop-blur-sm sm:items-center sm:p-4">
              <button type="button" aria-label="Cerrar" className="absolute inset-0 cursor-default" onClick={() => setSelectedSale(null)} />
              <div className="relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[min(42rem,calc(100vw-1.5rem))] animate-[modal-enter_160ms_ease-out] flex-col overflow-hidden rounded-3xl border border-[#e5e7eb] bg-white shadow-[0_24px_80px_rgba(17,24,39,0.22)] sm:max-h-[calc(100dvh-2rem)] sm:max-w-2xl">
                <div className="flex-none flex items-start justify-between gap-4 border-b border-[#e5e7eb] px-5 py-4 sm:px-8 sm:py-5">
                  <div>
                    <h2 style={{ fontFamily: 'var(--font-display)' }} className="text-xl font-black text-[#111827]">
                      Pedido {shortId(selectedSale.id)}
                    </h2>
                    <p className="mt-1 text-xs text-[#8A8A8A]">{selectedSale.created_at ? formatDate(selectedSale.created_at) : '—'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSale(null)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D3D3D3] bg-white text-[#4A4A4A] transition hover:border-[#0047AB] hover:text-[#0047AB]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6 space-y-5">
                  {/* Status */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#8A8A8A]">Estado:</span>
                    <StatusBadge status={selectedSale.status} type="sale" />
                  </div>

                  {/* Items */}
                  <div>
                    <h3 className="mb-3 text-sm font-bold text-[#111827]">Productos</h3>
                    <div className="divide-y divide-[#f1f5f9] rounded-xl border border-[#f1f5f9]">
                      {selectedSale.sale_item?.map((item) => {
                        const attrStr = parseAttributes(item.product_variant?.attributes ?? null)
                        const lineTotal = item.unit_price_usd * item.quantity
                        return (
                          <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F4F4F4]">
                              {item.product?.image_url ? (
                                <Image src={item.product.image_url} alt={item.product.name} fill sizes="48px" className="object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[#9CA3AF]">📦</div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-[#111827]">{item.product?.name ?? 'Producto eliminado'}</p>
                              {item.product_variant?.name && <p className="text-xs text-[#8A8A8A]">{item.product_variant.name}{attrStr ? ` · ${attrStr}` : ''}</p>}
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-sm font-semibold text-[#111827]">{formatCurrency(lineTotal)}</p>
                              <p className="text-xs text-[#8A8A8A]">{item.quantity} × {formatCurrency(item.unit_price_usd)}</p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Totals */}
                  <div className="rounded-xl border border-[#f1f5f9] bg-[#f8fafc] p-4">
                    <dl className="space-y-2">
                      <div className="flex justify-between">
                        <dt className="text-xs text-[#8A8A8A]">Subtotal</dt>
                        <dd className="text-sm font-semibold">{formatCurrency(selectedSale.subtotal_usd)}</dd>
                      </div>
                      {(selectedSale.custom_discount_usd ?? 0) > 0 && (
                        <div className="flex justify-between">
                          <dt className="text-xs text-[#8A8A8A]">Descuento</dt>
                          <dd className="text-sm font-semibold text-emerald-600">− {formatCurrency(selectedSale.custom_discount_usd ?? 0)}</dd>
                        </div>
                      )}
                      {(selectedSale.promotion_discount_usd ?? 0) > 0 && (
                        <div className="flex justify-between">
                          <dt className="text-xs text-[#8A8A8A]">Promoción</dt>
                          <dd className="text-sm font-semibold text-emerald-600">− {formatCurrency(selectedSale.promotion_discount_usd ?? 0)}</dd>
                        </div>
                      )}
                      <div className="border-t border-dashed border-[#e5e7eb] pt-2">
                        <div className="flex justify-between">
                          <dt className="text-sm font-bold text-[#111827]">Total</dt>
                          <dd className="text-lg font-black text-[#111827]">{formatCurrency(selectedSale.final_total_usd)}</dd>
                        </div>
                      </div>
                    </dl>
                  </div>

                  {/* Payment */}
                  <div className="rounded-xl border border-[#f1f5f9] bg-[#f8fafc] p-4">
                    <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-[#8A8A8A]">Detalles de pago</h4>
                    <dl className="space-y-1.5">
                      <div className="flex justify-between">
                        <dt className="text-xs text-[#8A8A8A]">Moneda</dt>
                        <dd className="text-xs font-semibold">{selectedSale.currency_paid ?? '—'}</dd>
                      </div>
                      {selectedSale.exchange_rate_snapshot != null && (
                        <div className="flex justify-between">
                          <dt className="text-xs text-[#8A8A8A]">Tasa</dt>
                          <dd className="text-xs font-semibold">Bs. {selectedSale.exchange_rate_snapshot.toFixed(2)}</dd>
                        </div>
                      )}
                      {selectedSale.payment_reference && (
                        <div className="flex justify-between">
                          <dt className="text-xs text-[#8A8A8A]">Referencia</dt>
                          <dd className="text-xs font-semibold">{selectedSale.payment_reference}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      <style jsx global>{`
        @keyframes modal-enter {
          0% { opacity: 0; transform: translateY(12px) scale(0.99); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  )
}
