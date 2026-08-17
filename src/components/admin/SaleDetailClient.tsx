'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Ban, Loader2, PackageCheck, Truck } from 'lucide-react'
import type { Database } from '@/types/database.types'
import { formatCurrency, formatDate } from '@/lib/utils/formatters'
import { updateSaleStatus } from '@/actions/admin-mutations'
import { useL2Auth } from '@/components/auth/L2AuthProvider'
import VoidSaleModal from '@/components/admin/VoidSaleModal'
import ShippingDetailsModal from '@/components/admin/ShippingDetailsModal'
import DeliveryEditModal from '@/components/admin/DeliveryEditModal'
import { DELIVERY_ENABLED } from '@/lib/feature-flags'

type SaleStatus = Database['public']['Enums']['sale_status']
type DeliveryMethod = Database['public']['Enums']['delivery_method']

type ProductVariant = {
	name: string | null
	sku: string | null
	attributes: Record<string, string> | null
}

type SaleItem = {
	id: string
	quantity: number
	unit_price_usd: number
	product: { name: string; images: string[] | null; image_url: string | null; product_image: { image_url: string }[] | null } | null
	product_variant: ProductVariant | null
}

type CustomerProfile = {
	full_name: string
	phone_number: string | null
	shipping_address: string | null
	dni: string
} | null

type Sale = {
	id: string
	created_at: string | null
	status: SaleStatus | null
	currency_paid: string | null
	exchange_rate_snapshot: number | null
	payment_reference: string | null
	subtotal_usd: number
	promotion_discount_usd: number | null
	custom_discount_usd: number | null
	final_total_usd: number
	delivery_method: DeliveryMethod | null
	national_carrier: string | null
	national_agency_address: string | null
	tracking_number: string | null
	motorizado_first_name: string | null
	motorizado_last_name: string | null
	pickup_ready_at: string | null
	customer_profile: CustomerProfile
	sale_item: SaleItem[]
}

const DELIVERY_LABELS: Record<DeliveryMethod, string> = {
	nacional: 'Envío nacional',
	delivery: 'Delivery',
	pickup: 'Pickup',
}

const STATUS_OPTIONS: { value: SaleStatus; label: string }[] = [
	{ value: 'pendiente', label: 'Pendiente' },
	{ value: 'pagado', label: 'Pagado' },
	{ value: 'enviado', label: 'Enviado' },
	// 'listo_para_recoger' implica pickup (método de entrega); se oculta
	// cuando DELIVERY_ENABLED es false.
	...(DELIVERY_ENABLED ? [{ value: 'listo_para_recoger' as SaleStatus, label: 'Listo para recoger' }] : []),
	{ value: 'completado', label: 'Completado' },
	{ value: 'cancelado', label: 'Cancelado' },
]

const STATUS_COLORS: Record<SaleStatus, string> = {
	pendiente: 'bg-amber-50  text-amber-700  border-amber-200',
	pagado: 'bg-blue-50   text-blue-700   border-blue-200',
	enviado: 'bg-purple-50 text-purple-700 border-purple-200',
	listo_para_recoger: 'bg-cyan-50 text-cyan-700 border-cyan-200',
	completado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
	cancelado: 'bg-red-50    text-red-700    border-red-200',
}



function parseAttributes(attrs: Record<string, string> | null): string {
	if (!attrs || Object.keys(attrs).length === 0) return ''
	return Object.entries(attrs)
		.map(([k, v]) => `${k}: ${v}`)
		.join(' · ')
}

export default function SaleDetailClient({
	sale,
	nationalShippingCompanies = [],
}: {
	sale: Sale
	nationalShippingCompanies?: string[]
}) {
	const [status, setStatus] = useState<SaleStatus | null>(sale.status)
	const [updating, setUpdating] = useState(false)
	const [voidModalOpen, setVoidModalOpen] = useState(false)
	const [shippingModalOpen, setShippingModalOpen] = useState(false)
	const [deliveryEditOpen, setDeliveryEditOpen] = useState(false)
	const router = useRouter()
	const { requireL2 } = useL2Auth()

	const deliveryMethod = sale.delivery_method

	const availableStatuses = STATUS_OPTIONS.filter((opt) => {
		// Cuando el flujo de entrega está deshabilitado, mostramos todos los
		// status sin la lógica que dependía de delivery_method.
		if (!DELIVERY_ENABLED) return true
		if (deliveryMethod === 'pickup') return opt.value !== 'enviado'
		return opt.value !== 'listo_para_recoger'
	})

	const handleStatusChange = async (newStatus: SaleStatus) => {
		// Cuando el flujo de entrega está deshabilitado, no abrimos el modal
		// de datos de envío: el status "enviado" se aplica sin requerir
		// tracking ni motorizado.
		if (newStatus === 'enviado' && DELIVERY_ENABLED) {
			if (!(await requireL2())) return
			setShippingModalOpen(true)
			return
		}

		if (!(await requireL2())) return

		setUpdating(true)
		setStatus(newStatus)
		try {
			await updateSaleStatus(sale.id, newStatus)
			router.refresh()
		} catch (err) {
			console.error('Error updating status:', err)
			setStatus(sale.status) // revert on error
		} finally {
			setUpdating(false)
		}
	}

	const currentStatus = status ?? 'pendiente'
	const statusColorClass = STATUS_COLORS[currentStatus]
	const canEditDelivery = currentStatus === 'pendiente' || currentStatus === 'pagado'

	return (
		<div className="grid gap-6 lg:grid-cols-[1fr_340px]">
			{/* ── LEFT: Items + Customer ─────────────────────────────── */}
			<div className="space-y-5">
				{/* Status selector */}
				<div className="stx-hover-lift flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-[0_8px_24px_rgba(17,24,39,0.04)]">
					<div>
						<p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Estado actual</p>
						<span className={`mt-1.5 inline-flex rounded-lg border px-3 py-1 text-xs font-semibold ${statusColorClass}`}>
							{STATUS_OPTIONS.find(o => o.value === currentStatus)?.label}
						</span>
					</div>
					<div className="flex flex-wrap items-center gap-3">
						<label htmlFor="status-select" className="text-xs font-semibold text-slate-500">
							Cambiar estado:
						</label>
						<select
							id="status-select"
							value={currentStatus}
							disabled={updating}
							onChange={(e) => handleStatusChange(e.target.value as SaleStatus)}
							className="h-10 rounded-xl border border-[#d3d3d3] bg-[#f8fafc] px-3 text-sm font-medium text-[#1C1C1C] outline-none transition focus:border-[#0047AB] focus:ring-2 focus:ring-[#0047AB]/20 disabled:opacity-50"
						>
							{availableStatuses.map(opt => (
								<option key={opt.value} value={opt.value}>{opt.label}</option>
							))}
						</select>
						{updating ? (
							<span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
								<Loader2 className="h-3.5 w-3.5 animate-spin" />
								Guardando…
							</span>
						) : null}
						{DELIVERY_ENABLED && canEditDelivery && (
							<button
								type="button"
								onClick={() => setDeliveryEditOpen(true)}
								disabled={updating}
								className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#d3d3d3] bg-white px-3 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB] disabled:cursor-not-allowed disabled:opacity-50"
							>
								<PackageCheck className="h-4 w-4" />
								Editar entrega
							</button>
						)}
						{currentStatus !== 'cancelado' ? (
							<button
								type="button"
								onClick={() => setVoidModalOpen(true)}
								disabled={updating}
								className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 text-sm font-semibold text-red-600 transition duration-200 hover:border-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
							>
								{updating ? (
									<Loader2 className="h-4 w-4 animate-spin" />
								) : (
									<Ban className="h-4 w-4" />
								)}
								Anular venta
							</button>
						) : null}
					</div>
				</div>

				{/* Products */}
				<div className="stx-hover-lift overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-[0_8px_24px_rgba(17,24,39,0.04)]">
					<div className="border-b border-[#f1f5f9] px-6 py-4">
						<h3 className="text-sm font-bold text-[#111827]">Productos del Pedido</h3>
						<p className="mt-0.5 text-xs text-slate-400">{sale.sale_item.length} {sale.sale_item.length === 1 ? 'artículo' : 'artículos'}</p>
					</div>
					<div className="divide-y divide-[#f1f5f9]">
						{sale.sale_item.map((item) => {
							const productImages = item.product?.product_image?.map((img) => img.image_url) ?? item.product?.images ?? []
						const thumbnail = productImages[0] ?? item.product?.image_url ?? null
							const attrStr = parseAttributes(item.product_variant?.attributes ?? null)
							const lineTotal = item.unit_price_usd * item.quantity

							return (
								<div key={item.id} className="flex items-center gap-4 px-6 py-4">
									{/* Thumbnail */}
									<div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
										{thumbnail ? (
											<Image src={thumbnail} alt={item.product?.name ?? ''} fill className="object-cover" unoptimized />
										) : (
											<div className="flex h-full w-full items-center justify-center text-slate-300">
												<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6">
													<path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M9 9.75h.008v.008H9V9.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
												</svg>
											</div>
										)}
									</div>

									{/* Info */}
									<div className="min-w-0 flex-1">
										<p className="truncate font-semibold text-slate-900">
											{item.product?.name ?? <span className="italic text-slate-400">Producto eliminado</span>}
										</p>
										{item.product_variant && (
											<p className="mt-0.5 text-xs text-slate-500">
												{item.product_variant.name}
												{attrStr ? ` · ${attrStr}` : ''}
											</p>
										)}
										{item.product_variant?.sku && (
											<p className="mt-0.5 font-mono text-[10px] text-slate-400">SKU: {item.product_variant.sku}</p>
										)}
									</div>

									{/* Qty + price */}
									<div className="shrink-0 text-right">
										<p className="text-sm font-semibold tabular-nums text-[#111827]">{formatCurrency(lineTotal)}</p>
										<p className="mt-0.5 text-xs text-slate-500">
											{item.quantity} × {formatCurrency(item.unit_price_usd)}
										</p>
									</div>
								</div>
							)
						})}
					</div>
				</div>

				{/* Customer info */}
				{sale.customer_profile && (
					<div className="stx-hover-lift rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-[0_8px_24px_rgba(17,24,39,0.04)]">
						<h3 className="mb-4 text-sm font-bold text-[#111827]">Datos del Cliente</h3>
						<dl className="grid gap-y-3 sm:grid-cols-2">
							{[
								['Nombre',    sale.customer_profile.full_name],
								['DNI/RIF',   sale.customer_profile.dni],
								['Teléfono',  sale.customer_profile.phone_number ?? '—'],
								['Dirección', sale.customer_profile.shipping_address ?? '—'],
							].map(([label, value]) => (
								<div key={label}>
									<dt className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{label}</dt>
									<dd className="mt-0.5 text-sm font-medium text-slate-700">{value}</dd>
								</div>
							))}
						</dl>
					</div>
				)}
			</div>

			{/* ── RIGHT: Delivery + Financial summary ──────────────── */}
			<div className="space-y-5">
				{/* Delivery info */}
				{DELIVERY_ENABLED && (
					<div className="stx-hover-lift rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-[0_8px_24px_rgba(17,24,39,0.04)]">
						<h3 className="mb-4 text-sm font-bold text-[#111827]">Entrega</h3>
						{sale.delivery_method ? (
							<dl className="space-y-2.5">
								<div className="flex items-center justify-between gap-2">
									<dt className="text-xs text-slate-500">Método</dt>
									<dd className="inline-flex items-center gap-1 rounded-lg bg-[#0047AB]/10 px-2.5 py-1 text-xs font-semibold text-[#0047AB]">
										{deliveryMethod === 'nacional' ? <Truck className="h-3 w-3" /> : deliveryMethod === 'delivery' ? <Truck className="h-3 w-3" /> : <PackageCheck className="h-3 w-3" />}
										{DELIVERY_LABELS[sale.delivery_method]}
									</dd>
								</div>
								{sale.delivery_method === 'nacional' && sale.national_carrier && (
									<div className="flex items-center justify-between gap-2">
										<dt className="text-xs text-slate-500">Empresa</dt>
										<dd className="text-right text-xs font-semibold text-slate-700">{sale.national_carrier}</dd>
									</div>
								)}
								{sale.delivery_method === 'nacional' && sale.national_agency_address && (
									<div className="flex items-start justify-between gap-2">
										<dt className="text-xs text-slate-500">Agencia</dt>
										<dd className="max-w-[60%] text-right text-xs font-semibold text-slate-700">{sale.national_agency_address}</dd>
									</div>
								)}
								{sale.tracking_number && (
									<div className="flex items-center justify-between gap-2">
										<dt className="text-xs text-slate-500">Tracking</dt>
										<dd className="font-mono text-right text-xs font-semibold text-slate-700">{sale.tracking_number}</dd>
									</div>
								)}
								{(sale.motorizado_first_name || sale.motorizado_last_name) && (
									<div className="flex items-center justify-between gap-2">
										<dt className="text-xs text-slate-500">Motorizado</dt>
										<dd className="text-right text-xs font-semibold text-slate-700">
											{sale.motorizado_first_name} {sale.motorizado_last_name}
										</dd>
									</div>
								)}
								{sale.pickup_ready_at && (
									<div className="flex items-center justify-between gap-2">
										<dt className="text-xs text-slate-500">Listo desde</dt>
										<dd className="text-right text-xs font-semibold text-slate-700">{formatDate(sale.pickup_ready_at)}</dd>
									</div>
								)}
							</dl>
						) : (
							<p className="text-xs text-slate-400">No se definió un método de entrega.</p>
						)}
					</div>
				)}

				<div className="stx-hover-lift rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-[0_8px_24px_rgba(17,24,39,0.04)]">
					<h3 className="mb-5 text-sm font-bold text-[#111827]">Resumen Financiero</h3>

					<dl className="space-y-3">
						<div className="flex items-center justify-between">
							<dt className="text-xs text-slate-500">Subtotal</dt>
							<dd className="text-sm font-semibold tabular-nums text-slate-800">{formatCurrency(sale.subtotal_usd)}</dd>
						</div>

						{(sale.promotion_discount_usd ?? 0) > 0 && (
							<div className="flex items-center justify-between">
								<dt className="text-xs text-slate-500">Desc. Promoción</dt>
								<dd className="text-sm font-semibold tabular-nums text-emerald-600">− {formatCurrency(sale.promotion_discount_usd ?? 0)}</dd>
							</div>
						)}

						{(sale.custom_discount_usd ?? 0) > 0 && (
							<div className="flex items-center justify-between">
								<dt className="text-xs text-slate-500">Desc. Personalizado</dt>
								<dd className="text-sm font-semibold tabular-nums text-emerald-600">− {formatCurrency(sale.custom_discount_usd ?? 0)}</dd>
							</div>
						)}

						<div className="my-1 border-t border-dashed border-[#e5e7eb]" />

						<div className="flex items-center justify-between">
							<dt className="text-sm font-bold text-[#111827]">Total Final</dt>
							<dd className="text-lg font-black tabular-nums text-[#111827]">{formatCurrency(sale.final_total_usd)}</dd>
						</div>
					</dl>

					{/* Payment details */}
					<div className="mt-6 rounded-xl border border-[#f1f5f9] bg-[#f8fafc] p-4">
						<h4 className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400">Detalles de Pago</h4>
						<dl className="space-y-2.5">
							{[
								['Moneda',        sale.currency_paid ?? '—'],
								['Tipo de pago',  (sale as any).payment_type || '—'],
								['Tasa de cambio', sale.exchange_rate_snapshot != null ? `Bs. ${sale.exchange_rate_snapshot.toFixed(2)}` : '—'],
								['Referencia',     sale.payment_reference ?? '—'],
								['Fecha',          sale.created_at ? formatDate(sale.created_at) : '—'],
							].map(([label, value]) => (
								<div key={label} className="flex items-center justify-between gap-2">
									<dt className="text-xs text-slate-500">{label}</dt>
									<dd className="text-right text-xs font-semibold text-slate-700 break-all">{value}</dd>
								</div>
							))}
						</dl>
					</div>
				</div>
			</div>

			<VoidSaleModal
				isOpen={voidModalOpen}
				onClose={() => setVoidModalOpen(false)}
				saleId={sale.id}
				totalUsd={sale.final_total_usd}
				itemCount={sale.sale_item.length}
			/>

			{DELIVERY_ENABLED && (deliveryMethod === 'nacional' || deliveryMethod === 'delivery') ? (
				<ShippingDetailsModal
					isOpen={shippingModalOpen}
					onClose={() => setShippingModalOpen(false)}
					saleId={sale.id}
					deliveryMethod={deliveryMethod}
				/>
			) : null}

			{DELIVERY_ENABLED && (
				<DeliveryEditModal
					isOpen={deliveryEditOpen}
					onClose={() => setDeliveryEditOpen(false)}
					saleId={sale.id}
					currentMethod={sale.delivery_method}
					currentCarrier={sale.national_carrier}
					currentAgency={sale.national_agency_address}
					nationalShippingCompanies={nationalShippingCompanies}
				/>
			)}
		</div>
	)
}
