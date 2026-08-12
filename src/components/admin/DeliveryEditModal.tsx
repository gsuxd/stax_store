'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { PackageCheck } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { updateSaleDelivery } from '@/actions/admin-mutations'
import { useL2Auth } from '@/components/auth/L2AuthProvider'
import type { Database } from '@/types/database.types'

type DeliveryMethod = Database['public']['Enums']['delivery_method']

type DeliveryEditModalProps = {
	isOpen: boolean
	onClose: () => void
	saleId: string
	currentMethod: DeliveryMethod | null
	currentCarrier: string | null
	currentAgency: string | null
	nationalShippingCompanies: string[]
}

export default function DeliveryEditModal({
	isOpen,
	onClose,
	saleId,
	currentMethod,
	currentCarrier,
	currentAgency,
	nationalShippingCompanies,
}: DeliveryEditModalProps) {
	const router = useRouter()
	const [method, setMethod] = useState<DeliveryMethod | ''>(currentMethod ?? '')
	const [carrier, setCarrier] = useState(currentCarrier ?? '')
	const [agency, setAgency] = useState(currentAgency ?? '')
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

		if (method === 'nacional' && (!carrier.trim() || !agency.trim())) {
			setErrorMessage('Para envío nacional debes indicar la empresa y la dirección de la agencia.')
			return
		}

		if (!(await requireL2())) return

		setIsLoading(true)
		try {
			await updateSaleDelivery(saleId, {
				delivery_method: (method || 'pickup') as DeliveryMethod,
				national_carrier: method === 'nacional' ? carrier : null,
				national_agency_address: method === 'nacional' ? agency : null,
			})
			router.refresh()
			handleClose()
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Ocurrió un error inesperado al actualizar el método de entrega.'
			setErrorMessage(message)
		} finally {
			setIsLoading(false)
		}
	}

	const inputClass =
		'h-10 w-full rounded-xl border border-[#d3d3d3] bg-[#f8fafc] px-3 text-sm text-[#1C1C1C] outline-none transition focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20'
	const labelClass = 'block text-xs font-semibold text-slate-500 mb-1'

	return (
		<Modal isOpen={isOpen} onClose={handleClose} title="Editar método de entrega">
			<div className="space-y-4">
				<div className="flex items-start gap-3 rounded-2xl border border-[#f1f5f9] bg-[#f8fafc] p-4 text-sm text-[#4A4A4A]">
					<PackageCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0047AB]" />
					<div>
						<p className="font-semibold text-[#111827]">Cambiar método de entrega</p>
						<p className="mt-1 text-xs">Solo se puede editar mientras la venta esté pendiente o pagada.</p>
					</div>
				</div>

				<div className="grid gap-4">
					<div>
						<label className={labelClass}>Método de entrega</label>
						<select value={method} onChange={(e) => setMethod(e.target.value as DeliveryMethod | '')} className={inputClass}>
							<option value="">Seleccionar...</option>
							<option value="nacional">Envío nacional</option>
							<option value="delivery">Delivery</option>
							<option value="pickup">Pickup</option>
						</select>
					</div>

					{method === 'nacional' && (
						<>
							<div>
								<label className={labelClass}>Empresa de envío *</label>
								<select value={carrier} onChange={(e) => setCarrier(e.target.value)} className={inputClass}>
									<option value="">Seleccionar...</option>
									{nationalShippingCompanies.map((company) => (
										<option key={company} value={company}>{company}</option>
									))}
								</select>
								{nationalShippingCompanies.length === 0 && (
									<p className="mt-1 text-xs text-amber-600">
										No hay empresas configuradas. Agrégalas en Configuración del sitio.
									</p>
								)}
							</div>
							<div>
								<label className={labelClass}>Dirección de la agencia *</label>
								<input
									type="text"
									value={agency}
									onChange={(e) => setAgency(e.target.value)}
									placeholder="Av. Principal, Local 1"
									className={inputClass}
								/>
							</div>
						</>
					)}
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
						<PackageCheck className="h-4 w-4" />
						{isLoading ? 'Guardando…' : 'Guardar método de entrega'}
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