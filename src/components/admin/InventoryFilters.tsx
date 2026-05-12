'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState, useEffect } from 'react'
import { useDebounce } from 'use-debounce'
import MultiSelectSearch from '@/components/ui/MultiSelectSearch'

type SelectOption = {
	id: string
	name: string
}

type InventoryFiltersProps = {
	categories: SelectOption[]
	brands: SelectOption[]
}

export default function InventoryFilters({ categories, brands }: InventoryFiltersProps) {
	const router = useRouter()
	const searchParams = useSearchParams()

	const currentQ = searchParams.get('q') || ''
	const currentCategories = searchParams.get('categories')?.split(',').filter(Boolean) || []
	const currentBrands = searchParams.get('brands')?.split(',').filter(Boolean) || []

	const [searchTerm, setSearchTerm] = useState(currentQ)
	const [debouncedSearch] = useDebounce(searchTerm, 400)

	const [selectedCategories, setSelectedCategories] = useState<string[]>(currentCategories)
	const [selectedBrands, setSelectedBrands] = useState<string[]>(currentBrands)
	
	const [debouncedCategories] = useDebounce(selectedCategories, 600)
	const [debouncedBrands] = useDebounce(selectedBrands, 600)

	// Sync when URL params change from outside (e.g., clearing filters)
	useEffect(() => {
		setSearchTerm(searchParams.get('q') || '')
		setSelectedCategories(searchParams.get('categories')?.split(',').filter(Boolean) || [])
		setSelectedBrands(searchParams.get('brands')?.split(',').filter(Boolean) || [])
	}, [searchParams])

	useEffect(() => {
		const newQ = debouncedSearch
		const newCats = debouncedCategories.join(',')
		const newBrands = debouncedBrands.join(',')
		
		const params = new URLSearchParams(searchParams.toString())
		let hasChanges = false

		if (newQ !== (searchParams.get('q') || '')) {
			if (newQ) params.set('q', newQ)
			else params.delete('q')
			hasChanges = true
		}

		if (newCats !== (searchParams.get('categories') || '')) {
			if (newCats) params.set('categories', newCats)
			else params.delete('categories')
			hasChanges = true
		}

		if (newBrands !== (searchParams.get('brands') || '')) {
			if (newBrands) params.set('brands', newBrands)
			else params.delete('brands')
			hasChanges = true
		}

		if (hasChanges) {
			router.replace(`/admin/inventory?${params.toString()}`)
		}
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [debouncedSearch, debouncedCategories, debouncedBrands])

	const clearFilters = () => {
		setSearchTerm('')
		setSelectedCategories([])
		setSelectedBrands([])
		router.replace('/admin/inventory')
	}

	const hasActiveFilters = currentQ || currentCategories.length > 0 || currentBrands.length > 0

	return (
		<div className="flex flex-col gap-4 rounded-3xl border border-[#e5e7eb] bg-white p-4 shadow-[0_14px_40px_rgba(17,24,39,0.03)] xl:flex-row xl:items-start">
			{/* Input de Búsqueda */}
			<div className="relative flex-1 w-full xl:max-w-md">
				<div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
					<svg
						className="h-4 w-4 text-[#8A8A8A]"
						xmlns="http://www.w3.org/2000/svg"
						fill="none"
						viewBox="0 0 24 24"
						strokeWidth={2}
						stroke="currentColor"
					>
						<path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
					</svg>
				</div>
				<input
					type="text"
					value={searchTerm}
					onChange={(e) => setSearchTerm(e.target.value)}
					placeholder="Buscar por nombre o SKU..."
					className="min-h-[48px] w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] pl-10 pr-4 text-sm text-[#1C1C1C] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
				/>
			</div>

			{/* Filtros Multiselección */}
			<div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-start">
				<div className="flex-1 w-full relative z-20">
					<MultiSelectSearch
						options={categories}
						selectedIds={selectedCategories}
						onSelect={setSelectedCategories}
						placeholder={`Categorías (${selectedCategories.length})`}
						noOptionsMessage="No se encontraron categorías"
					/>
				</div>

				<div className="flex-1 w-full relative z-10">
					<MultiSelectSearch
						options={brands}
						selectedIds={selectedBrands}
						onSelect={setSelectedBrands}
						placeholder={`Marcas (${selectedBrands.length})`}
						noOptionsMessage="No se encontraron marcas"
					/>
				</div>

				{hasActiveFilters && (
					<button
						type="button"
						onClick={clearFilters}
						className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-2xl border border-[#D3D3D3] bg-white px-4 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
					>
						Limpiar
					</button>
				)}
			</div>
		</div>
	)
}
