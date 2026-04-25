'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/types/database.types'
import type { VariantWithProduct } from '@/app/(admin)/admin/inventory/page'

type InventoryTableClientProps = {
	variants: VariantWithProduct[]
}

export default function InventoryTableClient({ variants }: InventoryTableClientProps) {
	const [updatingId, setUpdatingId] = useState<string | null>(null)
	const [toast, setToast] = useState<{ id: string, message: string } | null>(null)
	const router = useRouter()
	const supabase = createBrowserClient<Database>(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
	)

	const showToast = (id: string, message: string) => {
		setToast({ id, message })
		setTimeout(() => setToast(null), 3000)
	}

	const updateStock = async (variantId: string, newStock: number) => {
		if (newStock < 0) return
		setUpdatingId(variantId)

		try {
			const { error } = await supabase
				.from('product_variant')
				.update({ stock: newStock })
				.eq('id', variantId)

			if (error) throw error

			showToast(variantId, 'Guardado')
			router.refresh()
		} catch (error) {
			console.error('Error updating stock:', error)
			showToast(variantId, 'Error')
		} finally {
			setUpdatingId(null)
		}
	}

	const handleBlur = (variantId: string, value: string, currentStock: number) => {
		const parsed = parseInt(value, 10)
		if (!isNaN(parsed) && parsed !== currentStock && parsed >= 0) {
			updateStock(variantId, parsed)
		}
	}

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, variantId: string, currentStock: number) => {
		if (e.key === 'Enter') {
			e.preventDefault()
			const target = e.target as HTMLInputElement
			target.blur()
		}
	}

	return (
		<section className="mx-auto max-w-6xl space-y-6">
			<header className="stx-hover-lift flex flex-col justify-between gap-4 rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)] sm:flex-row sm:items-center">
				<div>
					<h3 style={{ fontFamily: 'var(--font-display)' }} className="text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl">
						Control de Inventario
					</h3>
					<p className="mt-1 text-sm text-slate-500">Gestiona las existencias por variante de cada producto.</p>
				</div>
			</header>

			<div className="overflow-hidden rounded-3xl border border-[#e5e7eb] bg-white shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
				<div className="overflow-x-auto">
					<table className="w-full text-left text-sm text-[#4A4A4A]">
						<thead className="border-b border-[#e5e7eb] bg-[#f8fafc] text-xs font-semibold uppercase tracking-[0.05em] text-slate-500">
							<tr>
								<th scope="col" className="px-6 py-4">Producto</th>
								<th scope="col" className="px-6 py-4">SKU</th>
								<th scope="col" className="px-6 py-4">Atributos</th>
								<th scope="col" className="px-6 py-4">Stock Disponible</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-[#e5e7eb]">
							{variants.length === 0 ? (
								<tr>
									<td colSpan={4} className="px-6 py-8 text-center text-slate-500">
										No hay variantes de inventario disponibles.
									</td>
								</tr>
							) : (
								variants.map((variant) => {
									const productName = variant.product?.name || 'Producto Desconocido'
									const image = variant.product?.image_url
									
									return (
										<tr key={variant.id} className="transition-colors hover:bg-slate-50">
											<td className="px-6 py-4">
												<div className="flex items-center gap-4">
													<div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
														{image ? (
															<Image src={image} alt={productName} fill className="object-cover" unoptimized />
														) : (
															<div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
																<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>
															</div>
														)}
													</div>
													<div className="flex flex-col">
														<span className="font-semibold text-slate-900">{productName}</span>
														<span className="text-xs text-slate-500">{variant.name}</span>
													</div>
												</div>
											</td>
											<td className="px-6 py-4">
												<span className="inline-flex rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
													{variant.sku}
												</span>
											</td>
											<td className="px-6 py-4">
												<div className="flex flex-col gap-1">
													{variant.attributes && Object.entries(variant.attributes as Record<string, string>).length > 0 ? (
														Object.entries(variant.attributes as Record<string, string>).map(([key, val]) => (
															<span key={key} className="text-xs text-slate-500">
																{key}: <span className="font-medium text-slate-700">{val}</span>
															</span>
														))
													) : (
														<span className="text-xs italic text-slate-400">N/A</span>
													)}
												</div>
											</td>
											<td className="px-6 py-4">
												<div className="flex items-center gap-3">
													<div className="flex items-center rounded-xl border border-[#d3d3d3] bg-white p-1">
														<button
															type="button"
															onClick={() => updateStock(variant.id, variant.stock - 1)}
															disabled={updatingId === variant.id || variant.stock <= 0}
															className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
														>
															-
														</button>
														<input
															type="number"
															defaultValue={variant.stock}
															key={`stock-${variant.id}-${variant.stock}`}
															onBlur={(e) => handleBlur(variant.id, e.target.value, variant.stock)}
															onKeyDown={(e) => handleKeyDown(e, variant.id, variant.stock)}
															disabled={updatingId === variant.id}
															className="w-14 bg-transparent text-center text-sm font-semibold text-slate-900 outline-none disabled:opacity-50"
														/>
														<button
															type="button"
															onClick={() => updateStock(variant.id, variant.stock + 1)}
															disabled={updatingId === variant.id}
															className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
														>
															+
														</button>
													</div>
													{toast?.id === variant.id && (
														<span className="animate-[modal-enter_160ms_ease-out] text-xs font-semibold text-emerald-600">
															{toast.message}
														</span>
													)}
												</div>
											</td>
										</tr>
									)
								})
							)}
						</tbody>
					</table>
				</div>
			</div>
		</section>
	)
}
