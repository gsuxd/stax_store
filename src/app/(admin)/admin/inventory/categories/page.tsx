import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import CategoriesManager from '@/components/admin/CategoriesManager'
import type { Database } from '@/types/database.types'

type CategoryRow = Database['public']['Tables']['category']['Row']

export default async function AdminCategoriesPage() {
	const supabase = await createClient()

	const { data, error } = await supabase
		.from('category')
		.select('*')
		.order('name', { ascending: true })

	if (error) {
		logger.error('AdminCategoriesPage', 'Error al cargar categorias', { error: error.message })
		return (
			<section className="mx-auto max-w-6xl space-y-6">
				<header className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
					<h3 style={{ fontFamily: 'var(--font-display)' }} className="text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl">
						Gestion de Categorias
					</h3>
				</header>

				<div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
					No se pudieron cargar las categorias. Intenta nuevamente.
				</div>
			</section>
		)
	}

	const categories: CategoryRow[] = data ?? []

	return <CategoriesManager categories={categories} />
}
