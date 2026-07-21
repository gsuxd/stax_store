'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Ban } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { voidSale } from '@/actions/admin-mutations'
import { useL2Auth } from '@/components/auth/L2AuthProvider'
import { formatCurrency } from '@/lib/utils/formatters'

type VoidSaleModalProps = {
	isOpen: boolean
	onClose: () => void
	saleId: string
	totalUsd: number
	itemCount: number
}

export default function VoidSaleModal({ isOpen, onClose, saleId, totalUsd, itemCount }: VoidSaleModalProps) {
	const router = useRouter()
	const [isLoading, setIsLoading] = useState(false)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const { requireL2 } = useL2Auth()

	const handleClose = () => {
		if (isLoading) return
		setErrorMessage(null)
		onClose()
	}

	const handleConfirm = async () => {
		setErrorMessage(null)

		if (!(await requireL2())) return

		setIsLoading(true)
		try {
			await voidSale(saleId)
			router.refresh()
			handleClose()
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Ocurrió un error inesperado al anular la venta.'
			setErrorMessage(message)
		} finally {
			setIsLoading(false)
		}
	}

	return (
		<Modal isOpen={isOpen} onClose={handleClose} title="Anular venta">
			<div className="space-y-4">
				<div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
					<Ban className="mt-0.5 h-5 w-5 shrink-0" />
					<div>
						<p className="font-semibold">Esta acción no se puede deshacer.</p>
						<p className="mt-1">
							Se anulará la venta, se cambiará su estado a <strong>Cancelado</strong> y se restaurará el stock de los {itemCount} {itemCount === 1 ? 'artículo' : 'artículos'} al inventario.
						</p>
					</div>
				</div>

				<dl className="rounded-2xl border border-[#f1f5f9] bg-[#f8fafc] p-4 text-sm">
					<div className="flex items-center justify-between">
						<dt className="text-slate-500">Total de la venta</dt>
						<dd className="font-semibold tabular-nums text-[#111827]">{formatCurrency(totalUsd)}</dd>
					</div>
				</dl>

				{errorMessage ? (
					<div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{errorMessage}</div>
				) : null}

				<div className="flex items-center gap-3 pt-1">
					<button
						type="button"
						onClick={handleConfirm}
						disabled={isLoading}
						className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white transition duration-200 hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
					>
						<Ban className="h-4 w-4" />
						{isLoading ? 'Anulando…' : 'Anular venta'}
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
