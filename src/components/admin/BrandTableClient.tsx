'use client'

import { useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import BrandModal from '@/components/admin/BrandModal'
import DeleteBrandModal from '@/components/admin/DeleteBrandModal'
import { buildPageWindow } from '@/lib/pagination'
import type { SingleSelectOption } from '@/components/ui/SingleSelectSearch'
import type { Database } from '@/types/database.types'

type BrandRow = Database['public']['Tables']['brand']['Row']
type BrandWithCount = BrandRow & { product?: [{ count: number }] | { count: number } | null }

type BrandTableClientProps = {
	brands: BrandWithCount[]
	pagination?: { page: number; perPage: number; total?: number }
	reassignOptions?: SingleSelectOption[]
}

export default function BrandTableClient({ brands, pagination, reassignOptions = [] }: BrandTableClientProps) {
	const pathname = usePathname()
	const searchParams = useSearchParams()

	const buildPageHref = (newPage: number, perPage?: number) => {
		const params = new URLSearchParams(searchParams?.toString() || '')
		params.set('page', String(newPage))
		if (perPage) params.set('perPage', String(perPage))
		return `${pathname}?${params.toString()}`
	}
	const [isBrandModalOpen, setIsBrandModalOpen] = useState(false)
  const [editingBrand, setEditingBrand] = useState<Pick<BrandRow, 'id' | 'name' | 'slug' | 'primary_color' | 'logo_url' | 'is_active' | 'show_in_storefront'> | null>(null)
	const [deletingBrand, setDeletingBrand] = useState<{ id: string; name: string; productCount: number } | null>(null)

	const openCreateModal = () => {
		setEditingBrand(null)
		setIsBrandModalOpen(true)
	}

	const openEditModal = (brand: BrandRow) => {
    setEditingBrand({
      id: brand.id,
      name: brand.name,
      slug: brand.slug,
      primary_color: brand.primary_color,
      logo_url: brand.logo_url,
      is_active: brand.is_active,
      show_in_storefront: brand.show_in_storefront,
    })
		setIsBrandModalOpen(true)
	}

	const closeBrandModal = () => {
		setIsBrandModalOpen(false)
		setEditingBrand(null)
	}

	const openDeleteModal = (brand: BrandWithCount) => {
		setDeletingBrand({
			id: brand.id,
			name: brand.name,
			productCount: getProductCount(brand),
		})
	}

	const closeDeleteModal = () => {
		setDeletingBrand(null)
	}

	const getProductCount = (brand: BrandWithCount) => {
		if (!brand.product) return 0
		if (Array.isArray(brand.product)) {
			return brand.product[0]?.count ?? 0
		}
		return (brand.product as { count: number }).count ?? 0
	}

	return (
		<section className="mx-auto max-w-6xl space-y-6">
			<header className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div>
						<p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">Catálogo</p>
						<h3 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl">
							Gestión de Marcas
						</h3>
					</div>
					<button
						type="button"
						onClick={openCreateModal}
						className="inline-flex h-10 items-center justify-center rounded-xl bg-[#0047AB] px-4 text-sm font-semibold text-white transition duration-200 hover:bg-[#191970]"
					>
						+ Nueva Marca
					</button>
				</div>
			</header>

			<div className="overflow-hidden rounded-3xl border border-[#e5e7eb] bg-white shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
				<div className="overflow-x-auto">
					<table className="min-w-full divide-y divide-slate-200 text-sm">
						<thead className="bg-slate-50">
							<tr className="text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
								<th className="px-4 py-3">Logo</th>
								<th className="px-4 py-3">Nombre</th>
								<th className="px-4 py-3">Slug</th>
								<th className="px-4 py-3 text-center">Productos</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-center">Storefront</th>
                <th className="px-4 py-3">Acciones</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-slate-100 bg-white">
							{brands.length === 0 ? (
								<tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-500">
										No hay marcas registradas.
									</td>
								</tr>
							) : (
								brands.map((brand) => {
									const isActive = Boolean(brand.is_active)
									const count = getProductCount(brand)

									return (
										<tr key={brand.id} className="transition duration-200 hover:bg-slate-50/70">
											<td className="px-4 py-3">
												{brand.logo_url ? (
													<>
														{/* eslint-disable-next-line @next/next/no-img-element */}
														<img
															src={brand.logo_url}
															alt={`Logo de ${brand.name}`}
															width={40}
															height={40}
															className="h-10 w-10 rounded-full object-cover shadow-sm border border-slate-200"
														/>
													</>
												) : (
													<div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-500 border border-slate-300">
														<span className="text-xs font-bold uppercase">{brand.name.substring(0, 2)}</span>
													</div>
												)}
											</td>
											<td className="px-4 py-3 font-semibold text-slate-800">{brand.name}</td>
											<td className="px-4 py-3 text-slate-600">{brand.slug}</td>
											<td className="px-4 py-3 text-center font-medium text-slate-700">{count}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          {isActive ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {brand.show_in_storefront ? (
                          <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">Visible</span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
											<td className="px-4 py-3">
												<div className="flex items-center gap-2">
													<button
														type="button"
														onClick={() => openEditModal(brand)}
														className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition duration-200 hover:border-slate-300 hover:bg-slate-50"
													>
														Editar
													</button>
													<button
														type="button"
														onClick={() => openDeleteModal(brand)}
														className="inline-flex h-8 items-center justify-center rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 transition duration-200 hover:border-red-300 hover:bg-red-50"
													>
														Eliminar
													</button>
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

				{/* Pagination placeholder: rely on search params page/perPage if provided */}
				<div className="px-4 py-3">
					{/* If the parent page passes pagination via query params, controls will navigate accordingly. */}
					{/* Keep minimal controls for now: prev/next based on page param */}
									{(() => {
										const page = pagination?.page ?? (parseInt(searchParams?.get('page') || '1', 10) || 1)
										const perPage = pagination?.perPage ?? (parseInt(searchParams?.get('perPage') || '20', 10) || 20)
										const total = pagination?.total
										const totalPages = total ? Math.max(1, Math.ceil(total / perPage)) : undefined

										return (
											<div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-end">
												{page > 1 ? <a href={buildPageHref(page - 1, perPage)} className="inline-flex items-center gap-2 rounded-2xl border border-[#d3d3d3] bg-white px-3 py-2 text-sm font-medium text-[#4a4a4a]">Anterior</a> : <span className="inline-flex items-center gap-2 rounded-2xl border border-transparent px-3 py-2 text-sm text-slate-400">Anterior</span>}
												{totalPages ? buildPageWindow(page, totalPages, 5).map((p) => (
													<a key={p} href={buildPageHref(p, perPage)} className={`inline-flex items-center justify-center w-9 h-9 rounded-full text-sm ${p === page ? 'bg-(--primary) text-white' : 'bg-white border border-[#e5e7eb] text-[#4a4a4a]'}`}>{p}</a>
												)) : null}
												{totalPages && page < totalPages ? <a href={buildPageHref(page + 1, perPage)} className="inline-flex items-center gap-2 rounded-2xl bg-(--primary) px-3 py-2 text-sm font-medium text-white">Siguiente</a> : <span className="inline-flex items-center gap-2 rounded-2xl border border-transparent px-3 py-2 text-sm text-slate-400">Siguiente</span>}
											</div>
										)
									})()}
				</div>

			<BrandModal
				isOpen={isBrandModalOpen}
				onClose={closeBrandModal}
				onSuccess={() => closeBrandModal()}
				initialData={editingBrand}
			/>

			<DeleteBrandModal
				isOpen={Boolean(deletingBrand)}
				onClose={closeDeleteModal}
				onSuccess={() => closeDeleteModal()}
				brand={deletingBrand}
				reassignOptions={reassignOptions}
			/>
		</section>
	)
}
