'use client'

import React, { useState, Fragment } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Pencil, Trash2, Download } from 'lucide-react'
import type { ProductWithRelations } from '@/app/(admin)/admin/inventory/page'
import InventoryFilters from '@/components/admin/InventoryFilters'
import { Tooltip } from '@/components/ui/Tooltip'
import AdminHeader from '@/components/ui/AdminHeader'
import StatusBadge from '@/components/ui/StatusBadge'
import { deleteProduct, updateProductVariantStock } from '@/actions/admin-mutations'
import { useL2Auth } from '@/components/auth/L2AuthProvider'

type InventoryHubClientProps = {
	products: ProductWithRelations[]
	categories: { id: string; name: string }[]
	brands: { id: string; name: string }[]
	totalCount: number
}

export default function InventoryHubClient({ products, categories, brands, totalCount, pagination }: InventoryHubClientProps & { pagination?: { page: number; perPage: number; total?: number } }) {
	const pathname = usePathname()
	const searchParams = useSearchParams()

	const buildPageHref = (newPage: number) => {
		const params = new URLSearchParams(searchParams?.toString() || '')
		params.set('page', String(newPage))
		return `${pathname}?${params.toString()}`
	}
	const [updatingId, setUpdatingId] = useState<string | null>(null)
	const [toast, setToast] = useState<{ id: string, message: string } | null>(null)
	const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set())
	const router = useRouter()
	const { requireL2 } = useL2Auth()

	const showToast = (id: string, message: string) => {
		setToast({ id, message })
		setTimeout(() => setToast(null), 3000)
	}

	const perPageOptions = [10, 20, 50]

	const page = (pagination?.page ?? parseInt(searchParams?.get('page') || '1', 10)) || 1
	const perPage = (pagination?.perPage ?? parseInt(searchParams?.get('perPage') || '20', 10)) || 20
	const total = pagination?.total ?? totalCount
	const totalPages = total ? Math.max(1, Math.ceil((total || 0) / perPage)) : undefined

	const buildPageHrefLocal = (newPage: number, perPageOverride?: number) => {
		const params = new URLSearchParams(searchParams?.toString() || '')
		params.set('page', String(newPage))
		if (perPageOverride) params.set('perPage', String(perPageOverride))
		return `${pathname}?${params.toString()}`
	}

	const updateStock = async (variantId: string, newStock: number) => {
		if (newStock < 0) return
		if (!(await requireL2())) return
		setUpdatingId(variantId)

		try {
			await updateProductVariantStock(variantId, newStock)

			showToast(variantId, 'Guardado')
			router.refresh()
		} catch (error) {
			console.error('Error updating stock:', error)
			showToast(variantId, 'Error')
		} finally {
			setUpdatingId(null)
		}
	}

	const handleDeleteProduct = async (id: string) => {
		if (!window.confirm('¿Estás seguro de eliminar este producto? Esta acción no se puede deshacer y eliminará todo su inventario.')) return;
		if (!(await requireL2())) return;
		
		try {
			await deleteProduct(id)
			
			router.refresh()
		} catch (error) {
			console.error('Error deleting product:', error)
			alert('Hubo un error al intentar eliminar el producto.')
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

	const toggleExpand = (productId: string) => {
		setExpandedProducts((prev) => {
			const next = new Set(prev)
			if (next.has(productId)) next.delete(productId)
			else next.add(productId)
			return next
		})
	}

	const exportToCSV = () => {
		const headers = ['Producto (Nombre)', 'Marca', 'SKU', 'Atributos', 'Stock Actual', 'Precio de Ajuste']
		const rows: string[][] = []

		products.forEach(product => {
			const brandName = product.brand?.name || 'N/A'
			const productName = product.name || 'Sin nombre'

			if (!product.product_variant || product.product_variant.length === 0) {
				rows.push([
					`"${productName.replace(/"/g, '""')}"`,
					`"${brandName.replace(/"/g, '""')}"`,
					`"${product.sku?.replace(/"/g, '""') || ''}"`,
					'""',
					'0',
					'0'
				])
				return
			}

			product.product_variant.forEach(variant => {
				let attributesStr = ''
				if (variant.attributes) {
					attributesStr = Object.entries(variant.attributes as Record<string, string>)
						.map(([k, v]) => `${k}: ${v}`)
						.join(' | ')
				}
				rows.push([
					`"${productName.replace(/"/g, '""')}"`,
					`"${brandName.replace(/"/g, '""')}"`,
					`"${variant.sku?.replace(/"/g, '""') || ''}"`,
					`"${attributesStr.replace(/"/g, '""')}"`,
					variant.stock.toString(),
					(variant.price_adjustment || 0).toString()
				])
			})
		})

		const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
		const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
		
		const link = document.createElement('a')
		const url = URL.createObjectURL(blob)
		link.setAttribute('href', url)
		
		const dateStr = new Date().toISOString().split('T')[0]
		link.setAttribute('download', `inventario_shop_stax_${dateStr}.csv`)
		
		document.body.appendChild(link)
		link.click()
		document.body.removeChild(link)
	}

	return (
		<section className="space-y-6">
			<AdminHeader
				title="Gestión de Inventario"
				description={`${totalCount} ${totalCount === 1 ? 'producto encontrado' : 'productos encontrados'}`}
				section="Administración"
				actionButton={
					<div className="flex flex-col gap-2 sm:flex-row sm:items-center">
						<button
							onClick={exportToCSV}
							className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#d3d3d3] bg-white px-4 text-sm font-medium text-[#4A4A4A] transition duration-200 hover:bg-slate-50 sm:w-auto"
						>
							<Download size={18} />
							Exportar CSV
						</button>
						<Link
							href="/admin/inventory/new"
							className="inline-flex h-11 w-full shrink-0 items-center justify-center rounded-xl bg-[#0047AB] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(0,71,171,0.2)] transition duration-200 hover:bg-[#191970] focus:outline-none focus:ring-2 focus:ring-[#0047AB] focus:ring-offset-2 sm:w-auto"
						>
							+ Nuevo Producto
						</Link>
					</div>
				}
			/>
			
			<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<div className="flex-1">
					<InventoryFilters categories={categories} brands={brands} />
				</div>
			</div>

			{pagination ? (
				<div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#e5e7eb] bg-white p-3 sm:flex-row sm:items-center sm:justify-between sm:p-2">
					<div className="flex flex-wrap items-center gap-3">
						<div className="text-sm text-slate-600">Página {page}{totalPages ? ` de ${totalPages}` : ''}</div>
						<div className="flex flex-wrap items-center gap-2">
							{perPageOptions.map((opt) => (
								<Link key={opt} href={buildPageHrefLocal(1, opt)} className={`inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-xs sm:text-sm ${perPage === opt ? 'bg-(--primary) text-white' : 'bg-white border border-[#d3d3d3] text-[#4a4a4a]'}`}>{opt}</Link>
							))}
						</div>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						{page > 1 ? <Link href={buildPageHrefLocal(page - 1, perPage)} className="inline-flex items-center gap-2 rounded-2xl border border-[#d3d3d3] bg-white px-3 py-2 text-sm font-medium text-[#4a4a4a]">Anterior</Link> : <span className="inline-flex items-center gap-2 rounded-2xl border border-transparent px-3 py-2 text-sm text-slate-400">Anterior</span>}
						{totalPages ? (
							Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
								const p = Math.max(1, Math.min(totalPages, page - 2 + i))
								return (
									<Link key={p} href={buildPageHrefLocal(p, perPage)} className={`inline-flex items-center justify-center w-9 h-9 rounded-full text-sm ${p === page ? 'bg-(--primary) text-white' : 'bg-white border border-[#e5e7eb] text-[#4a4a4a]'}`}>{p}</Link>
								)
							})
						) : null}
						{(!totalPages || page < (totalPages || 0)) ? <Link href={buildPageHrefLocal(page + 1, perPage)} className="inline-flex items-center gap-2 rounded-2xl bg-(--primary) px-3 py-2 text-sm font-medium text-white">Siguiente</Link> : <span className="inline-flex items-center gap-2 rounded-2xl border border-transparent px-3 py-2 text-sm text-slate-400">Siguiente</span>}
					</div>
				</div>
			) : null}

			<div className="overflow-hidden rounded-3xl border border-[#e5e7eb] bg-white shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
				<div className="overflow-x-auto">
					<table className="w-full text-left text-sm text-[#4A4A4A]">
						<thead className="border-b border-[#e5e7eb] bg-[#f8fafc] text-xs font-semibold uppercase tracking-[0.05em] text-slate-500">
							<tr>
								<th scope="col" className="px-6 py-4 w-10"></th>
								<th scope="col" className="px-6 py-4">Producto</th>
								<th scope="col" className="px-6 py-4">Marca</th>
								<th scope="col" className="px-6 py-4">Estado</th>
								<th scope="col" className="px-6 py-4 text-right">Acciones</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-[#e5e7eb]">
							{products.length === 0 ? (
								<tr>
									<td colSpan={5} className="px-6 py-8 text-center text-slate-500">
										No hay productos que coincidan con la búsqueda o filtros.
									</td>
								</tr>
							) : (
								products.map((product) => {
									const hasVariants = product.product_variant && product.product_variant.length > 0
									const isExpanded = expandedProducts.has(product.id)

									return (
										<Fragment key={product.id}>
											<tr className={`transition-colors hover:bg-slate-50 ${isExpanded ? 'bg-slate-50/50' : ''}`}>
												<td className="px-6 py-4">
													{hasVariants && (
														<button
															onClick={() => toggleExpand(product.id)}
															className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100"
														>
															<svg
																className={`h-3 w-3 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
																fill="none"
																viewBox="0 0 24 24"
																stroke="currentColor"
															>
																<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
															</svg>
														</button>
													)}
												</td>
												<td className="px-6 py-4">
													<div className="flex items-center gap-4">
														<div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
															{product.image_url ? (
																<Image src={product.image_url} alt={product.name} fill className="object-cover" unoptimized />
															) : (
																<div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
																	<svg
																		xmlns="http://www.w3.org/2000/svg"
																		fill="none"
																		viewBox="0 0 24 24"
																		strokeWidth={1.5}
																		stroke="currentColor"
																		className="h-5 w-5"
																	>
																		<path
																			strokeLinecap="round"
																			strokeLinejoin="round"
																			d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
																		/>
																	</svg>
																</div>
															)}
														</div>
														<div className="flex flex-col">
															<span className="font-semibold text-slate-900">{product.name}</span>
															<span className="text-xs text-slate-500">{product.sku}</span>
														</div>
													</div>
												</td>
												<td className="px-6 py-4">
													<span className="text-sm font-medium text-slate-600">
														{product.brand?.name || <span className="italic text-slate-400">N/A</span>}
													</span>
												</td>
												<td className="px-6 py-4">
													<StatusBadge status={product.is_published ? 'true' : 'false'} type="inventory" />
												</td>
												<td className="px-6 py-4 text-right">
													<div className="flex items-center justify-end gap-2">
														<Tooltip content="Editar producto">
															<Link
																href={`/admin/inventory/${product.id}`}
																className="flex rounded-lg p-2 text-slate-400 transition-colors hover:bg-[#0047AB]/10 hover:text-[#0047AB]"
															>
																<Pencil size={18} />
															</Link>
														</Tooltip>
														<Tooltip content="Eliminar producto">
															<button onClick={() => handleDeleteProduct(product.id)} className="flex rounded-lg p-2 text-slate-400 transition-colors hover:bg-[#E8272A]/10 hover:text-[#E8272A]">
																<Trash2 size={18} />
															</button>
														</Tooltip>
													</div>
												</td>
											</tr>

											{/* Sub-grid (Variantes) */}
											{isExpanded && hasVariants && (
												<tr className="bg-slate-50/30">
													<td></td>
													<td colSpan={4} className="px-6 py-4">
														<div className="rounded-2xl border border-[#e5e7eb] bg-white p-4 shadow-sm">
															<h4 className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
																Variantes de Inventario
															</h4>
															<div className="space-y-3">
																{product.product_variant.map((variant) => (
																	<div
																		key={variant.id}
																		className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 gap-4"
																	>
																		<div className="flex flex-col">
																			<span className="font-semibold text-slate-800">{variant.name}</span>
																			<div className="mt-1 flex flex-wrap items-center gap-2">
																				<span className="inline-flex rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
																					{variant.sku}
																				</span>
																				{variant.attributes && Object.keys(variant.attributes).length > 0 && (
																					<div className="flex gap-2 border-l border-slate-200 pl-2">
																						{Object.entries(variant.attributes as Record<string, string>).map(([k, v]) => (
																							<span key={k} className="text-[10px] text-slate-500">
																								{k}: <span className="font-medium text-slate-700">{v}</span>
																							</span>
																						))}
																					</div>
																				)}
																			</div>
																		</div>
																		<div className="flex items-center gap-3">
																			<span className="text-xs font-medium text-slate-500">Stock:</span>
																			<div className="flex items-center gap-2">
																				<div className="flex items-center rounded-xl border border-[#d3d3d3] bg-white p-1">
																					<button
																						type="button"
																						onClick={() => updateStock(variant.id, variant.stock - 1)}
																						disabled={updatingId === variant.id || variant.stock <= 0}
																						className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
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
																						className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
																					>
																						+
																					</button>
																				</div>
																				<div className="w-16">
																					{toast?.id === variant.id && (
																						<span className="animate-[modal-enter_160ms_ease-out] text-xs font-semibold text-emerald-600">
																							{toast.message}
																						</span>
																					)}
																				</div>
																			</div>
																		</div>
																	</div>
																))}
															</div>
														</div>
													</td>
												</tr>
											)}
										</Fragment>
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
