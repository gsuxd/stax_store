'use client'

import { useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { deletePromotion } from '@/actions/promotions'
import PromotionEditorModal from '@/components/admin/PromotionEditorModal'
import type { Promotion, PromotionTargetOption } from '@/types/promotions'

type ToastState = {
	tone: 'success' | 'error'
	message: string
}

type PromotionOffersEditorProps = {
	promotions: Promotion[]
	products: PromotionTargetOption[]
	categories: PromotionTargetOption[]
	brands: PromotionTargetOption[]
	setToast: (toast: ToastState) => void
	refresh: () => void
}

function formatDiscount(promotion: Promotion) {
	const suffix = promotion.discount_type === 'PERCENTAGE' ? '%' : ' USD'
	return `${promotion.discount_value}${suffix}`
}

function resolveTargetLabel(
	promotion: Promotion,
	products: PromotionTargetOption[],
	categories: PromotionTargetOption[],
	brands: PromotionTargetOption[],
) {
	const targetMap =
		promotion.target_type === 'CATEGORY'
			? categories
			: promotion.target_type === 'BRAND'
				? brands
				: products

	return targetMap.find((item) => item.id === promotion.target_id)?.name ?? 'Sin objetivo'
}

function resolveTargetTypeLabel(targetType: string | null) {
	switch (targetType) {
		case 'CATEGORY':
			return 'Categoría'
		case 'BRAND':
			return 'Marca'
		default:
			return 'Producto'
	}
}

function parseDate(value: string | null) {
	if (!value) return null
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return null
	return date.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function PromotionOffersEditor({ promotions, products, categories, brands, setToast, refresh }: PromotionOffersEditorProps) {
	const [busyId, setBusyId] = useState<string | null>(null)
	const [isModalOpen, setIsModalOpen] = useState(false)
	const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null)

	const sortedPromotions = useMemo(
		() => [...promotions].sort((left, right) => left.name.localeCompare(right.name, 'es')),
		[promotions],
	)

	const openCreateModal = () => {
		setEditingPromotion(null)
		setIsModalOpen(true)
	}

	const openEditModal = (promotion: Promotion) => {
		setEditingPromotion(promotion)
		setIsModalOpen(true)
	}

	const handleDelete = async (promotion: Promotion) => {
		if (!window.confirm(`Eliminar oferta "${promotion.name}"?`)) return

		setBusyId(promotion.id)
		try {
			await deletePromotion(promotion.id)
			setToast({ tone: 'success', message: 'Oferta eliminada' })
			refresh()
		} catch (error) {
			setToast({ tone: 'error', message: error instanceof Error ? error.message : 'No se pudo eliminar la oferta' })
		} finally {
			setBusyId(null)
		}
	}

	return (
		<div className="grid gap-6">
			<div className="space-y-4 rounded-3xl border border-[#e5e7eb] bg-white p-5 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div>
						<p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Lista actual</p>
						<h3 className="mt-1 text-lg font-black tracking-[-0.03em] text-[#111827]">Ofertas cargadas</h3>
					</div>
					<button type="button" onClick={openCreateModal} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition hover:border-[#0047ab] hover:text-[#0047ab]">
						<Plus className="h-4 w-4" />
						Nueva oferta
					</button>
				</div>

				<div className="space-y-3">
					{sortedPromotions.length === 0 ? (
						<div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
							No hay ofertas todavía.
						</div>
					) : (
						sortedPromotions.map((promotion) => {
							const targetLabel = resolveTargetLabel(promotion, products, categories, brands)
							const targetTypeLabel = resolveTargetTypeLabel(promotion.target_type)

							return (
								<article key={promotion.id} className="flex gap-4 rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4 transition duration-200 hover:border-slate-300">
									<div className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400">
										<span className="text-sm font-black text-[#0047ab]">%</span>
									</div>
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">{targetTypeLabel}</span>
											<span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${promotion.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
												{promotion.is_active ? 'Activa' : 'Inactiva'}
											</span>
										</div>
										<h4 className="mt-2 truncate text-base font-bold text-[#111827]">{promotion.name}</h4>
										<p className="mt-1 text-sm text-slate-500">Aplica a {targetLabel}</p>
										<div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
											<span className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-600">Descuento: {formatDiscount(promotion)}</span>
											{promotion.min_price_threshold != null ? (
												<span className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-600">Mínimo: ${promotion.min_price_threshold.toFixed(2)}</span>
											) : null}
											{promotion.start_date ? <span className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-600">Inicio: {parseDate(promotion.start_date)}</span> : null}
											{promotion.end_date ? <span className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-600">Fin: {parseDate(promotion.end_date)}</span> : null}
										</div>
										<div className="mt-3 flex flex-wrap gap-2">
											<button type="button" onClick={() => openEditModal(promotion)} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-[#0047ab]/25 hover:text-[#0047ab]">
												<Pencil className="h-3.5 w-3.5" />
												Editar
											</button>
											<button type="button" onClick={() => handleDelete(promotion)} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:text-red-700" disabled={busyId === promotion.id}>
												<Trash2 className="h-3.5 w-3.5" />
												{busyId === promotion.id ? 'Eliminando...' : 'Eliminar'}
											</button>
										</div>
									</div>
								</article>
							)
						})
					)}
				</div>
			</div>

			<PromotionEditorModal
				isOpen={isModalOpen}
				onClose={() => setIsModalOpen(false)}
				initialValues={editingPromotion}
				products={products}
				categories={categories}
				brands={brands}
				setToast={setToast}
				refresh={refresh}
			/>
		</div>
	)
}