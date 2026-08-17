'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Modal from '@/components/ui/Modal'
import SingleSelectSearch, { type SingleSelectOption } from '@/components/ui/SingleSelectSearch'
import type { Database } from '@/types/database.types'
import { deleteCategory, getCategoryDeleteImpact } from '@/actions/admin-mutations'
import { useL2Auth } from '@/components/auth/L2AuthProvider'

type DeleteCategoryModalProps = {
	isOpen: boolean
	onClose: () => void
	onSuccess: () => void
	category: Pick<Database['public']['Tables']['category']['Row'], 'id' | 'name'> | null
	reassignOptions: SingleSelectOption[]
}

type DeleteMode = 'delete_products' | 'reassign'
type CategoryImpact = { totalProductCount: number; orphanProductCount: number } | null

export default function DeleteCategoryModal({ isOpen, onClose, onSuccess, category, reassignOptions }: DeleteCategoryModalProps) {
	const router = useRouter()
	const [isLoading, setIsLoading] = useState(false)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [mode, setMode] = useState<DeleteMode>('delete_products')
	const [reassignToCategoryId, setReassignToCategoryId] = useState<string>('')
	const [impact, setImpact] = useState<CategoryImpact>(null)
	const [loadingImpact, setLoadingImpact] = useState(false)
	const { requireL2 } = useL2Auth()

	const options = useMemo(
		() => (category ? reassignOptions.filter((opt) => opt.id !== category.id) : reassignOptions),
		[reassignOptions, category],
	)

	useEffect(() => {
		if (!isOpen || !category) {
			setImpact(null)
			return
		}
		let cancelled = false
		setLoadingImpact(true)
		setErrorMessage(null)
		getCategoryDeleteImpact(category.id)
			.then((result) => {
				if (!cancelled) setImpact(result)
			})
			.catch((error) => {
				if (!cancelled) {
					const message = error instanceof Error ? error.message : 'No se pudo obtener el impacto de la categoria.'
					setErrorMessage(message)
				}
			})
			.finally(() => {
				if (!cancelled) setLoadingImpact(false)
			})
		return () => {
			cancelled = true
		}
	}, [isOpen, category?.id])

	const handleClose = () => {
		if (isLoading) return
		setErrorMessage(null)
		setMode('delete_products')
		setReassignToCategoryId('')
		setImpact(null)
		onClose()
	}

	const handleConfirmDelete = async () => {
		if (!category) return
		setErrorMessage(null)

		if (mode === 'reassign' && !reassignToCategoryId) {
			setErrorMessage('Selecciona la categoria destino para reasignar los productos.')
			return
		}

		if (!(await requireL2())) return
		setIsLoading(true)

		try {
			await deleteCategory({
				categoryId: category.id,
				mode,
				reassignToCategoryId: mode === 'reassign' ? reassignToCategoryId : null,
			})

			onSuccess()
			router.refresh()
			handleClose()
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Ocurrio un error inesperado al eliminar la categoria.'
			setErrorMessage(message)
		} finally {
			setIsLoading(false)
		}
	}

	const orphanCount = impact?.orphanProductCount ?? 0
	const hasOrphans = orphanCount > 0
	const canConfirm =
		Boolean(category) &&
		(!hasOrphans || mode === 'delete_products' || (mode === 'reassign' && Boolean(reassignToCategoryId)))

	return (
		<Modal isOpen={isOpen} onClose={handleClose} title="Eliminar Categoria">
			<div className="space-y-4">
				<div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
					<p className="font-semibold">Esta accion no se puede deshacer.</p>
					<p className="mt-1">
						Se eliminara la categoria {category ? `"${category.name}"` : ''} de forma permanente.
					</p>
					{loadingImpact ? (
						<p className="mt-2 text-xs text-amber-800/80">Calculando impacto...</p>
					) : impact && impact.totalProductCount > 0 ? (
						<p className="mt-2 text-xs text-amber-800/80">
							Hay {impact.totalProductCount} producto{impact.totalProductCount === 1 ? '' : 's'} en esta categoria.
							{hasOrphans
								? ` ${orphanCount} lo${orphanCount === 1 ? '' : 's'} tienen como unica categoria.`
								: ' Ninguno la tiene como unica categoria, no hay productos huerfanos.'}
						</p>
					) : null}
				</div>

				{hasOrphans ? (
					<fieldset className="space-y-3" disabled={isLoading}>
						<legend className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
							{orphanCount} producto{orphanCount === 1 ? '' : 's'} quedaria{orphanCount === 1 ? '' : 'n'} huerfano{orphanCount === 1 ? '' : 's'}
						</legend>

						<label
							className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition duration-200 ${
								mode === 'delete_products' ? 'border-red-300 bg-red-50/60' : 'border-[#e5e7eb] bg-white hover:border-slate-300'
							}`}
						>
							<input
								type="radio"
								name="delete-category-mode"
								value="delete_products"
								checked={mode === 'delete_products'}
								onChange={() => setMode('delete_products')}
								className="mt-0.5 h-4 w-4 cursor-pointer accent-red-600"
							/>
							<div>
								<p className="text-sm font-semibold text-slate-800">Eliminar tambien los productos huerfanos</p>
								<p className="mt-0.5 text-xs text-slate-500">
									Borra los {orphanCount} producto{orphanCount === 1 ? '' : 's'} (incluyendo variantes, imagenes y categoria).
								</p>
							</div>
						</label>

						<label
							className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition duration-200 ${
								mode === 'reassign' ? 'border-[#0047AB] bg-[#eef6ff]' : 'border-[#e5e7eb] bg-white hover:border-slate-300'
							}`}
						>
							<input
								type="radio"
								name="delete-category-mode"
								value="reassign"
								checked={mode === 'reassign'}
								onChange={() => setMode('reassign')}
								className="mt-0.5 h-4 w-4 cursor-pointer accent-[#0047AB]"
							/>
							<div className="flex-1 space-y-2">
								<p className="text-sm font-semibold text-slate-800">Reasignar a otra categoria</p>
								<p className="text-xs text-slate-500">
									Mueve los {orphanCount} producto{orphanCount === 1 ? '' : 's'} a la categoria que elijas. La categoria actual se elimina.
								</p>
								{mode === 'reassign' ? (
									<div className="pt-1">
										<SingleSelectSearch
											options={options}
											value={reassignToCategoryId}
											onChange={setReassignToCategoryId}
											placeholder="Buscar categoria destino..."
											disabled={isLoading}
										/>
										{options.length === 0 ? (
											<p className="mt-2 text-xs text-red-600">
												No hay otras categorias disponibles. Crea una nueva o selecciona &quot;Eliminar tambien los productos huerfanos&quot;.
											</p>
										) : null}
									</div>
								) : null}
							</div>
						</label>
					</fieldset>
				) : null}

				{errorMessage ? (
					<div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{errorMessage}</div>
				) : null}

				<div className="flex items-center gap-3 pt-1">
					<button
						type="button"
						onClick={handleConfirmDelete}
						disabled={isLoading || !canConfirm}
						className="inline-flex h-11 items-center justify-center rounded-xl bg-red-600 px-5 text-sm font-semibold text-white transition duration-200 hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
					>
						{isLoading ? 'Eliminando...' : 'Confirmar eliminacion'}
					</button>
					<button
						type="button"
						onClick={handleClose}
						disabled={isLoading}
						className="inline-flex h-11 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white px-5 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB] disabled:cursor-not-allowed disabled:border-[#e5e7eb] disabled:bg-[#f8fafc] disabled:text-slate-400"
					>
						Cancelar
					</button>
				</div>
			</div>
		</Modal>
	)
}
