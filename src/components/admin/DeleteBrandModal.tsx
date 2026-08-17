'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Modal from '@/components/ui/Modal'
import SingleSelectSearch, { type SingleSelectOption } from '@/components/ui/SingleSelectSearch'
import { deleteBrand } from '@/actions/admin-mutations'
import { useL2Auth } from '@/components/auth/L2AuthProvider'

type DeleteBrandModalProps = {
	isOpen: boolean
	onClose: () => void
	onSuccess: () => void
	brand: { id: string; name: string; productCount: number } | null
	reassignOptions: SingleSelectOption[]
}

type DeleteMode = 'delete_products' | 'reassign'

export default function DeleteBrandModal({ isOpen, onClose, onSuccess, brand, reassignOptions }: DeleteBrandModalProps) {
	const router = useRouter()
	const [isLoading, setIsLoading] = useState(false)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [mode, setMode] = useState<DeleteMode>('delete_products')
	const [reassignToBrandId, setReassignToBrandId] = useState<string>('')
	const { requireL2 } = useL2Auth()

	const options = useMemo(
		() => (brand ? reassignOptions.filter((opt) => opt.id !== brand.id) : reassignOptions),
		[reassignOptions, brand],
	)

	const handleClose = () => {
		if (isLoading) return
		setErrorMessage(null)
		setMode('delete_products')
		setReassignToBrandId('')
		onClose()
	}

	const handleConfirmDelete = async () => {
		if (!brand) return
		setErrorMessage(null)

		if (mode === 'reassign' && !reassignToBrandId) {
			setErrorMessage('Selecciona la marca destino para reasignar los productos.')
			return
		}

		if (!(await requireL2())) return
		setIsLoading(true)

		try {
			await deleteBrand({
				brandId: brand.id,
				mode,
				reassignToBrandId: mode === 'reassign' ? reassignToBrandId : null,
			})

			onSuccess()
			router.refresh()
			handleClose()
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Ocurrió un error inesperado al eliminar la marca.'
			setErrorMessage(message)
		} finally {
			setIsLoading(false)
		}
	}

	const productCount = brand?.productCount ?? 0
	const hasProducts = productCount > 0
	const canConfirm =
		Boolean(brand) &&
		(!hasProducts || mode === 'delete_products' || (mode === 'reassign' && Boolean(reassignToBrandId)))

	return (
		<Modal isOpen={isOpen} onClose={handleClose} title="Eliminar Marca">
			<div className="space-y-4">
				<div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
					<p className="font-semibold">Esta acción no se puede deshacer.</p>
					<p className="mt-1">
						Se eliminará la marca {brand ? `"${brand.name}"` : ''} de forma permanente.
						{hasProducts ? (
							<>
								{' '}
								Esta marca tiene <strong>{productCount}</strong> producto{productCount === 1 ? '' : 's'} asociado{productCount === 1 ? '' : 's'}.
							</>
						) : null}
					</p>
				</div>

				{hasProducts ? (
					<fieldset className="space-y-3" disabled={isLoading}>
						<legend className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
							¿Qué hacemos con los productos?
						</legend>

						<label
							className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition duration-200 ${
								mode === 'delete_products' ? 'border-red-300 bg-red-50/60' : 'border-[#e5e7eb] bg-white hover:border-slate-300'
							}`}
						>
							<input
								type="radio"
								name="delete-brand-mode"
								value="delete_products"
								checked={mode === 'delete_products'}
								onChange={() => setMode('delete_products')}
								className="mt-0.5 h-4 w-4 cursor-pointer accent-red-600"
							/>
							<div>
								<p className="text-sm font-semibold text-slate-800">Eliminar también los productos</p>
								<p className="mt-0.5 text-xs text-slate-500">
									Borra los {productCount} producto{productCount === 1 ? '' : 's'} (incluyendo variantes, imágenes y categorías).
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
								name="delete-brand-mode"
								value="reassign"
								checked={mode === 'reassign'}
								onChange={() => setMode('reassign')}
								className="mt-0.5 h-4 w-4 cursor-pointer accent-[#0047AB]"
							/>
							<div className="flex-1 space-y-2">
								<p className="text-sm font-semibold text-slate-800">Reasignar a otra marca</p>
								<p className="text-xs text-slate-500">
									Mueve los productos a la marca que elijas. La marca actual se elimina.
								</p>
								{mode === 'reassign' ? (
									<div className="pt-1">
										<SingleSelectSearch
											options={options}
											value={reassignToBrandId}
											onChange={setReassignToBrandId}
											placeholder="Buscar marca destino..."
											disabled={isLoading}
										/>
										{options.length === 0 ? (
											<p className="mt-2 text-xs text-red-600">
												No hay otras marcas disponibles. Crea una marca nueva o selecciona &quot;Eliminar también los productos&quot;.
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
						{isLoading ? 'Eliminando...' : 'Confirmar eliminación'}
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
