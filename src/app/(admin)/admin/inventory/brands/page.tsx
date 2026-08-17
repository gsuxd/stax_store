import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import BrandTableClient from '@/components/admin/BrandTableClient'
import type { Database } from '@/types/database.types'

type BrandRow = Database['public']['Tables']['brand']['Row']
export type BrandWithCount = BrandRow & { product: [{ count: number }] | { count: number } | null }

export default async function AdminBrandsPage({ searchParams }: { searchParams: Promise<{ page?: string; perPage?: string }> }) {
	const { page = '1', perPage = '20' } = await searchParams
	const pageNum = parseInt(page || '1', 10) || 1
	const perPageNum = parseInt(perPage || '20', 10) || 20

	const supabase = await createClient()

	const start = (pageNum - 1) * perPageNum
	const end = start + perPageNum - 1

	const { data, error, count } = await supabase
		.from('brand')
		.select('*, product(count)', { count: 'exact' })
		.order('name', { ascending: true })
		.range(start, end)

	// Lista plana de marcas para el selector "Reasignar a otra marca" del
	// DeleteBrandModal. Carga fuera de la paginación para ofrecer cualquier
	// marca, no solo las de la página actual.
	const { data: reassignData, error: reassignError } = await supabase
		.from('brand')
		.select('id, name')
		.order('name', { ascending: true })

	if (error) {
		logger.error('AdminBrandsPage', 'Error al cargar marcas', { error: error.message })
		return (
			<section className="mx-auto max-w-6xl space-y-6">
				<header className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
					<h3 style={{ fontFamily: 'var(--font-display)' }} className="text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl">
						Gestión de Marcas
					</h3>
				</header>

				<div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
					No se pudieron cargar las marcas. Intenta nuevamente.
				</div>
			</section>
		)
	}

	const brands = (data as unknown as BrandWithCount[]) ?? []
	const reassignOptions =
		reassignError || !reassignData
			? []
			: reassignData.map((b) => ({ id: b.id, name: b.name }))

	return (
		<BrandTableClient
			brands={brands}
			pagination={{ page: pageNum, perPage: perPageNum, total: count ?? 0 }}
			reassignOptions={reassignOptions}
		/>
	)
}
