'use client'

import { useState, useEffect, useMemo } from 'react'

export type DynamicVariant = {
	id: string
	name?: string | null
	sku?: string | null
	attributes?: Record<string, string> | null
	stock: number
	price_adjustment?: number | null
}

type DynamicVariantSelectorProps = {
	variants: DynamicVariant[]
	onVariantSelect: (variant: DynamicVariant | null) => void
}

export default function DynamicVariantSelector({
	variants,
	onVariantSelect,
}: DynamicVariantSelectorProps) {
	const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({})

	// 1. Extraer llaves dinámicas y sus valores únicos
	const { attributeKeys, attributeValues } = useMemo(() => {
		const keys = new Set<string>()
		const values: Record<string, Set<string>> = {}

		variants.forEach((v) => {
			if (v.attributes) {
				Object.entries(v.attributes).forEach(([key, value]) => {
					if (!value) return
					keys.add(key)
					if (!values[key]) values[key] = new Set()
					values[key].add(value)
				})
			}
		})

		const parsedValues: Record<string, string[]> = {}
		keys.forEach((key) => {
			parsedValues[key] = Array.from(values[key])
		})

		return {
			attributeKeys: Array.from(keys),
			attributeValues: parsedValues,
		}
	}, [variants])

	// 2. Lógica de Disponibilidad Cruzada
	const isValueAvailable = (attrKey: string, attrValue: string) => {
		// Evaluamos si existe al menos UNA variante que tenga este valor para esta llave,
		// que coincida con TODAS las demás llaves seleccionadas actualmente, y que tenga stock.
		return variants.some((v) => {
			if (!v.attributes) return false
			if (v.attributes[attrKey] !== attrValue) return false
			if (v.stock <= 0) return false

			for (const [selKey, selVal] of Object.entries(selectedAttributes)) {
				if (selKey === attrKey) continue // Ignorar la llave actual que estamos evaluando
				if (v.attributes[selKey] !== selVal) return false
			}

			return true
		})
	}

	const handleSelect = (attrKey: string, attrValue: string) => {
		setSelectedAttributes((prev) => {
			const isAlreadySelected = prev[attrKey] === attrValue
			const newSelected = { ...prev }

			if (isAlreadySelected) {
				delete newSelected[attrKey]
			} else {
				newSelected[attrKey] = attrValue
			}

			return newSelected
		})
	}

	// 3. Emisión de Variante Final
	useEffect(() => {
		const allKeysSelected = attributeKeys.every((key) => selectedAttributes[key] !== undefined)

		if (allKeysSelected) {
			const match = variants.find((v) => {
				if (v.stock <= 0) return false
				if (!v.attributes) return attributeKeys.length === 0

				return attributeKeys.every((key) => v.attributes![key] === selectedAttributes[key])
			})
			onVariantSelect(match || null)
		} else {
			onVariantSelect(null)
		}
	}, [selectedAttributes, attributeKeys, variants, onVariantSelect])

	if (variants.length === 0) return null

	return (
		<div className="space-y-6">
			{attributeKeys.map((key) => (
				<div key={key} className="space-y-3">
					<p className="text-sm font-semibold uppercase tracking-wider text-[#1C1C1C]">{key}</p>
					<div className="flex flex-wrap gap-2">
						{attributeValues[key].map((value) => {
							const isSelected = selectedAttributes[key] === value
							const isAvailable = isValueAvailable(key, value)

							let buttonClass = ''
							if (isSelected) {
								buttonClass = 'bg-[#0047AB] text-white border-[#0047AB]'
							} else if (isAvailable) {
								buttonClass =
									'bg-white border-[#d3d3d3] text-[#4A4A4A] hover:border-[#0047AB] hover:text-[#0047AB]'
							} else {
								buttonClass =
									'opacity-50 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200 relative overflow-hidden before:absolute before:left-[-10%] before:top-1/2 before:h-[1.5px] before:w-[120%] before:-rotate-[25deg] before:bg-slate-300'
							}

							return (
								<button
									key={value}
									type="button"
									disabled={!isAvailable && !isSelected}
									onClick={() => handleSelect(key, value)}
									className={`inline-flex min-w-[3rem] items-center justify-center rounded-xl border px-4 py-2 text-sm font-semibold transition duration-200 ${buttonClass}`}
								>
									{value}
								</button>
							)
						})}
					</div>
				</div>
			))}
		</div>
	)
}
