'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import Modal from '@/components/ui/Modal'
import type { Database } from '@/types/database.types'

type DeleteCategoryModalProps = {
	isOpen: boolean
	onClose: () => void
	onSuccess: () => void
	category: Pick<Database['public']['Tables']['category']['Row'], 'id' | 'name'> | null
}

export default function DeleteCategoryModal({ isOpen, onClose, onSuccess, category }: DeleteCategoryModalProps) {
	const router = useRouter()
	const [isLoading, setIsLoading] = useState(false)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)

	const supabase = createBrowserClient<Database>(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
	)

	const handleClose = () => {
		if (isLoading) {
			return
		}

		setErrorMessage(null)
		onClose()
	}

	const handleConfirmDelete = async () => {
		if (!category) {
			return
		}

		setErrorMessage(null)
		setIsLoading(true)

		try {
			const { error } = await supabase.from('category').delete().eq('id', category.id)

			if (error) {
				throw new Error(`No se pudo eliminar la categoria: ${error.message}`)
			}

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

	return (
		<Modal isOpen={isOpen} onClose={handleClose} title="Eliminar Categoria">
			<div className="space-y-4">
				<div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
					<p className="font-semibold">Esta accion no se puede deshacer.</p>
					<p className="mt-1">Se eliminara la categoria {category ? `"${category.name}"` : ''} de forma permanente.</p>
				</div>

				{errorMessage ? (
					<div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{errorMessage}</div>
				) : null}

				<div className="flex items-center gap-3 pt-1">
					<button
						type="button"
						onClick={handleConfirmDelete}
						disabled={isLoading || !category}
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
