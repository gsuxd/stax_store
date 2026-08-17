'use client'

import { useMemo } from 'react'
import { useState } from 'react'
import CategoryModal from '@/components/admin/CategoryModal'
import DeleteCategoryModal from '@/components/admin/DeleteCategoryModal'
import type { SingleSelectOption } from '@/components/ui/SingleSelectSearch'
import type { Database } from '@/types/database.types'

type CategoryRow = Database['public']['Tables']['category']['Row']

type CategoriesManagerProps = {
	categories: CategoryRow[]
}

export default function CategoriesManager({ categories }: CategoriesManagerProps) {
	const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)
	const [editingCategory, setEditingCategory] = useState<Pick<CategoryRow, 'id' | 'name' | 'slug' | 'is_active' | 'icon_class' | 'show_in_navbar' | 'navbar_index'> | null>(null)
	const [deletingCategory, setDeletingCategory] = useState<Pick<CategoryRow, 'id' | 'name'> | null>(null)

	const reassignOptions = useMemo<SingleSelectOption[]>(
		() => categories.map((c) => ({ id: c.id, name: c.name })),
		[categories],
	)

	const openCreateModal = () => {
		setEditingCategory(null)
		setIsCategoryModalOpen(true)
	}

	const openEditModal = (category: CategoryRow) => {
		setEditingCategory({
			id: category.id,
			name: category.name,
			slug: category.slug,
			is_active: category.is_active,
			icon_class: category.icon_class,
			show_in_navbar: category.show_in_navbar,
			navbar_index: category.navbar_index,
		})
		setIsCategoryModalOpen(true)
	}

	const closeCategoryModal = () => {
		setIsCategoryModalOpen(false)
		setEditingCategory(null)
	}

	return (
		<section className="mx-auto max-w-6xl space-y-6">
			<header className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div>
						<p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">Catalogo</p>
						<h3 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl">
							Gestion de Categorias
						</h3>
					</div>
					<button
						type="button"
						onClick={openCreateModal}
						className="inline-flex h-10 items-center justify-center rounded-xl bg-[#0047AB] px-4 text-sm font-semibold text-white transition duration-200 hover:bg-[#191970]"
					>
						Nueva Categoria
					</button>
				</div>
			</header>

			<div className="overflow-hidden rounded-3xl border border-[#e5e7eb] bg-white shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
				<div className="overflow-x-auto">
					<table className="min-w-full divide-y divide-slate-200 text-sm">
						<thead className="bg-slate-50">
							<tr className="text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
								<th className="px-4 py-3">Nombre</th>
								<th className="px-4 py-3">Slug</th>
								<th className="px-4 py-3">Estado</th>
								<th className="px-4 py-3">Acciones</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-slate-100 bg-white">
							{categories.length === 0 ? (
								<tr>
									<td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-500">
										No hay categorias registradas.
									</td>
								</tr>
							) : (
								categories.map((category) => {
									const isActive = Boolean(category.is_active)

									return (
										<tr key={category.id} className="transition duration-200 hover:bg-slate-50/70">
											<td className="px-4 py-3 font-semibold text-slate-800">{category.name}</td>
											<td className="px-4 py-3 text-slate-600">{category.slug}</td>
											<td className="px-4 py-3">
												<span className={`rounded-full px-2 py-1 text-xs font-semibold ${isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
													{isActive ? 'Activo' : 'Oculto'}
												</span>
											</td>
											<td className="px-4 py-3">
												<div className="flex items-center gap-2">
													<button
														type="button"
														onClick={() => openEditModal(category)}
														className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition duration-200 hover:border-slate-300 hover:bg-slate-50"
													>
														Editar
													</button>
													<button
														type="button"
														onClick={() => setDeletingCategory({ id: category.id, name: category.name })}
														className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition duration-200 hover:border-slate-300 hover:bg-slate-50"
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

			<CategoryModal
				isOpen={isCategoryModalOpen}
				onClose={closeCategoryModal}
				onSuccess={() => {
					closeCategoryModal()
				}}
				initialData={editingCategory}
			/>

			<DeleteCategoryModal
				isOpen={Boolean(deletingCategory)}
				onClose={() => setDeletingCategory(null)}
				onSuccess={() => setDeletingCategory(null)}
				category={deletingCategory}
				reassignOptions={reassignOptions}
			/>
		</section>
	)
}
