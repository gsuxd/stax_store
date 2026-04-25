import { createClient } from '@/lib/supabase/server'
import InventoryTableClient from '@/components/admin/InventoryTableClient'
import type { Database } from '@/types/database.types'

type ProductVariantRow = Database['public']['Tables']['product_variant']['Row']
export type VariantWithProduct = ProductVariantRow & {
	product: { name: string; is_published: boolean | null; image_url: string | null } | null
}

export default async function AdminInventoryPage() {
	const supabase = await createClient()

	const { data, error } = await supabase
		.from('product_variant')
		.select('*, product(name, is_published, image_url)')

	if (error) {
		return (
			<section className="mx-auto max-w-6xl space-y-6">
				<header className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
					<h3 style={{ fontFamily: 'var(--font-display)' }} className="text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl">
						Control de Inventario
					</h3>
				</header>

				<div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
					No se pudo cargar el inventario. Intenta nuevamente.
				</div>
			</section>
		)
	}

	const variants = (data as unknown as VariantWithProduct[]) ?? []

	// Ordenar en memoria por el nombre del producto
	variants.sort((a, b) => {
		const nameA = a.product?.name || ''
		const nameB = b.product?.name || ''
		return nameA.localeCompare(nameB)
	})

	return <InventoryTableClient variants={variants} />
}
