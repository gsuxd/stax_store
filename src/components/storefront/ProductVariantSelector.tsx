'use client'

import { useState, useEffect, useMemo } from 'react'

export type VariantType = {
	id: string
	name?: string | null
	size?: string | null
	color?: string | null
	stock: number
	price_adjustment?: number | null
}

type ProductVariantSelectorProps = {
	variants: VariantType[]
	onVariantSelect: (variant: VariantType | null) => void
}

export default function ProductVariantSelector({
	variants,
	onVariantSelect,
}: ProductVariantSelectorProps) {
	const [selectedSize, setSelectedSize] = useState<string | null>(null)
	const [selectedColor, setSelectedColor] = useState<string | null>(null)

	// Extraer arreglos únicos
	const sizes = useMemo(() => {
		const allSizes = variants.map((v) => v.size).filter((s): s is string => Boolean(s))
		return Array.from(new Set(allSizes))
	}, [variants])

	const colors = useMemo(() => {
		const allColors = variants.map((v) => v.color).filter((c): c is string => Boolean(c))
		return Array.from(new Set(allColors))
	}, [variants])

	// Lógica de Disponibilidad
	const isSizeAvailable = (size: string) => {
		if (!selectedColor) {
			return variants.some((v) => v.size === size && v.stock > 0)
		}
		return variants.some((v) => v.size === size && v.color === selectedColor && v.stock > 0)
	}

	const isColorAvailable = (color: string) => {
		if (!selectedSize) {
			return variants.some((v) => v.color === color && v.stock > 0)
		}
		return variants.some((v) => v.size === selectedSize && v.color === color && v.stock > 0)
	}

	// Manejo de Clicks y Efectos Secundarios
	const handleSizeClick = (size: string) => {
		if (selectedSize === size) {
			setSelectedSize(null)
			return
		}

		if (!isSizeAvailable(size)) return

		setSelectedSize(size)

		if (selectedColor) {
			const hasStock = variants.some((v) => v.size === size && v.color === selectedColor && v.stock > 0)
			if (!hasStock) {
				setSelectedColor(null)
			}
		}
	}

	const handleColorClick = (color: string) => {
		if (selectedColor === color) {
			setSelectedColor(null)
			return
		}

		if (!isColorAvailable(color)) return

		setSelectedColor(color)

		if (selectedSize) {
			const hasStock = variants.some((v) => v.color === color && v.size === selectedSize && v.stock > 0)
			if (!hasStock) {
				setSelectedSize(null)
			}
		}
	}

	// Emisión de Variante Final
	useEffect(() => {
		const needsSize = sizes.length > 0
		const needsColor = colors.length > 0

		let isComplete = true
		if (needsSize && !selectedSize) isComplete = false
		if (needsColor && !selectedColor) isComplete = false

		if (isComplete) {
			const match = variants.find(
				(v) =>
					(!needsSize || v.size === selectedSize) &&
					(!needsColor || v.color === selectedColor) &&
					v.stock > 0
			)
			onVariantSelect(match || null)
		} else {
			onVariantSelect(null)
		}
	}, [selectedSize, selectedColor, sizes.length, colors.length, variants, onVariantSelect])

	if (variants.length === 0) return null

	return (
		<div className="space-y-6">
			{colors.length > 0 && (
				<div className="space-y-3">
					<p className="text-sm font-semibold uppercase tracking-wider text-[#1C1C1C]">Color</p>
					<div className="flex flex-wrap gap-2">
						{colors.map((color) => {
							const isSelected = selectedColor === color
							const isAvailable = isColorAvailable(color)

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
									key={color}
									type="button"
									disabled={!isAvailable && !isSelected}
									onClick={() => handleColorClick(color)}
									className={`inline-flex min-w-[3rem] items-center justify-center rounded-xl border px-4 py-2 text-sm font-semibold transition duration-200 ${buttonClass}`}
								>
									{color}
								</button>
							)
						})}
					</div>
				</div>
			)}

			{sizes.length > 0 && (
				<div className="space-y-3">
					<p className="text-sm font-semibold uppercase tracking-wider text-[#1C1C1C]">Talla</p>
					<div className="flex flex-wrap gap-2">
						{sizes.map((size) => {
							const isSelected = selectedSize === size
							const isAvailable = isSizeAvailable(size)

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
									key={size}
									type="button"
									disabled={!isAvailable && !isSelected}
									onClick={() => handleSizeClick(size)}
									className={`inline-flex min-w-[3rem] items-center justify-center rounded-xl border px-4 py-2 text-sm font-semibold transition duration-200 ${buttonClass}`}
								>
									{size}
								</button>
							)
						})}
					</div>
				</div>
			)}
		</div>
	)
}
