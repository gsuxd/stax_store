import { createClient } from '@/lib/supabase/server'
import InventoryHubClient from '@/components/admin/InventoryHubClient'
import AdminHeader from '@/components/ui/AdminHeader'
import type { Database } from '@/types/database.types'

export type ProductWithRelations = Database['public']['Tables']['product']['Row'] & {
	brand: { name: string } | null
	product_category: { category_id: string; category: { name: string } | null }[]
	product_variant: Database['public']['Tables']['product_variant']['Row'][]
}

export default async function AdminInventoryPage({
	searchParams,
}: {
	searchParams: Promise<{ q?: string; categories?: string; brands?: string }>
}) {
	const { q, categories, brands } = await searchParams
	const supabase = await createClient()

	const [categoriesRes, brandsRes] = await Promise.all([
		supabase.from('category').select('id, name').order('name', { ascending: true }),
		supabase.from('brand').select('id, name').order('name', { ascending: true }),
	])

	const categoriesArr = categories ? categories.split(',').filter(Boolean) : []
	const brandsArr = brands ? brands.split(',').filter(Boolean) : []

	const selectStr = categoriesArr.length > 0 
		? '*, brand(name), product_category!inner(category_id, category(name)), product_variant(*)'
		: '*, brand(name), product_category(category_id, category(name)), product_variant(*)'

	let query = supabase
		.from('product')
		.select(selectStr, { count: 'exact' })
		.order('created_at', { ascending: false })

	if (q) {
		query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%`)
	}
	if (brandsArr.length > 0) {
		query = query.in('brand_id', brandsArr)
	}
	if (categoriesArr.length > 0) {
		query = query.in('product_category.category_id', categoriesArr)
	}

	const { data, error, count } = await query

	if (error) {
		return (
			<section className="mx-auto max-w-6xl space-y-6">
				<AdminHeader title="Gestión de Inventario" section="Administración" />

				<div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
					No se pudo cargar el inventario. Intenta nuevamente.
				</div>
			</section>
		)
	}

	const products = (data as unknown as ProductWithRelations[]) ?? []
	const categoriesOptions = categoriesRes.data || []
	const brandsOptions = brandsRes.data || []

	return (
		<div className="mx-auto max-w-6xl">
			<InventoryHubClient products={products} categories={categoriesOptions} brands={brandsOptions} totalCount={count || 0} />
		</div>
	)
}
