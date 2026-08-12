'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Truck } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { updateSaleStatus } from '@/actions/admin-mutations'
import { useL2Auth } from '@/components/auth/L2AuthProvider'

type ShippingDetailsModalProps = {
	isOpen: boolean
	onClose: () => void
	saleId: string
	deliveryMethod: 'nacional' | 'delivery'
}

export default function ShippingDetailsModal({ isOpen, onClose, saleId, deliveryMethod }: ShippingDetailsModalProps) {
	const router = useRouter()
	const [trackingNumber, setTrackingNumber] = useState('')
	const [motorizadoName, setMotorizadoName] = useState('')
	const [motorizadoLastname, setMotorizadoLastname] = useState('')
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
			await updateSaleStatus(saleId, 'enviado', {
				tracking_number: deliveryMethod === 'nacional' ? trackingNumber : null,
				motorizado_first_name: motorizadoName,
				motorizado_last_name: motorizadoLastname,
			})
			router.refresh()
			handleClose()
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Ocurrió un error inesperado al marcar la venta como enviada.'
			setErrorMessage(message)
		} finally {
			setIsLoading(false)
		}
	}

	const inputClass =
		'h-10 w-full rounded-xl border border-[#d3d3d3] bg-[#f8fafc] px-3 text-sm text-[#1C1C1C] outline-none transition focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20'
	const labelClass = 'block text-xs font-semibold text-slate-500 mb-1'

	return (
		<Modal isOpen={isOpen} onClose={handleClose} title="Marcar como enviado">
			<div className="space-y-4">
				<div className="flex items-start gap-3 rounded-2xl border border-[#f1f5f9] bg-[#f8fafc] p-4 text-sm text-[#4A4A4A]">
					<Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#0047AB]" />
					<div>
						<p className="font-semibold text-[#111827]">
							{deliveryMethod === 'nacional' ? 'Envío nacional' : 'Delivery'}
						</p>
						<p className="mt-1 text-xs">
							{deliveryMethod === 'nacional'
								? 'Indica el número de tracking de la encomienda y el motorizado que la llevó a la oficina.'
								: 'Indica el nombre y apellido del motorizado encargado del delivery.'}
						</p>
					</div>
				</div>

				<div className="grid gap-4">
					{deliveryMethod === 'nacional' && (
						<div>
							<label className={labelClass}>Número de tracking *</label>
							<input
								type="text"
								value={trackingNumber}
								onChange={(e) => setTrackingNumber(e.target.value)}
								placeholder="Ej: MRW123456789"
								className={inputClass}
								autoFocus
							/>
						</div>
					)}

					<div>
						<label className={labelClass}>Nombre del motorizado *</label>
						<input
							type="text"
							value={motorizadoName}
							onChange={(e) => setMotorizadoName(e.target.value)}
							placeholder="Nombre"
							className={inputClass}
						/>
					</div>

					<div>
						<label className={labelClass}>
							Apellido del motorizado {deliveryMethod === 'delivery' ? '*' : ''}
						</label>
						<input
							type="text"
							value={motorizadoLastname}
							onChange={(e) => setMotorizadoLastname(e.target.value)}
							placeholder="Apellido"
							className={inputClass}
						/>
					</div>
				</div>

				{errorMessage ? (
					<div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{errorMessage}</div>
				) : null}

				<div className="flex items-center gap-3 pt-1">
					<button
						type="button"
						onClick={handleConfirm}
						disabled={isLoading}
						className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0047AB] px-5 text-sm font-semibold text-white transition duration-200 hover:bg-[#003380] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
					>
						<Truck className="h-4 w-4" />
						{isLoading ? 'Guardando…' : 'Marcar como enviado'}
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
