import React from 'react'

type StatusType = 'sale' | 'inventory'

type StatusBadgeProps = {
	status: string | null | undefined
	type: StatusType
}

const SALE_COLORS: Record<string, string> = {
	pendiente:  'bg-amber-50  text-amber-700  border-amber-200',
	pagado:     'bg-blue-50   text-blue-700   border-blue-200',
	enviado:    'bg-purple-50 text-purple-700 border-purple-200',
	listo_para_recoger: 'bg-cyan-50 text-cyan-700 border-cyan-200',
	completado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
	cancelado:  'bg-red-50    text-red-700    border-red-200',
}

const INVENTORY_COLORS: Record<string, string> = {
	true:  'bg-emerald-50 text-emerald-700 border-emerald-200', // active/published
	false: 'bg-slate-50 text-slate-600 border-slate-200',       // inactive/draft
}

export default function StatusBadge({ status, type }: StatusBadgeProps) {
	if (status == null) return null

	const normalizedStatus = String(status).toLowerCase()

	let colorClass = 'bg-slate-50 text-slate-600 border-slate-200'
	let label = String(status)

	if (type === 'sale') {
		colorClass = SALE_COLORS[normalizedStatus] || colorClass
		label = normalizedStatus.charAt(0).toUpperCase() + normalizedStatus.slice(1)
	} else if (type === 'inventory') {
		if (normalizedStatus === 'true' || normalizedStatus === 'activo' || normalizedStatus === 'published') {
			colorClass = INVENTORY_COLORS['true']
			label = 'Activo'
		} else if (normalizedStatus === 'false' || normalizedStatus === 'inactivo' || normalizedStatus === 'draft') {
			colorClass = INVENTORY_COLORS['false']
			label = 'Inactivo'
		}
	}

	return (
		<span className={`inline-flex items-center justify-center rounded-lg border px-2.5 py-1 text-[11px] font-semibold tracking-wide ${colorClass}`}>
			{label}
		</span>
	)
}
