import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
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
	searchParams: Promise<{ q?: string; categories?: string; brands?: string; page?: string; perPage?: string }>
}) {
	const { q, categories, brands, page = '1', perPage = '20' } = await searchParams
	const pageNum = parseInt(page || '1', 10) || 1
	const perPageNum = parseInt(perPage || '20', 10) || 20
	const supabase = await createClient()

	const [categoriesRes, brandsRes] = await Promise.all([
		supabase.from('category').select('id, name').order('name', { ascending: true }),
		supabase.from('brand').select('id, name').order('name', { ascending: true }),
	])

	const categoriesArr = categories ? categories.split(',').filter(Boolean) : []
	const brandsArr = brands ? brands.split(',').filter(Boolean) : []

	const selectStr = categoriesArr.length > 0
		? 'id, name, slug, sku, is_published, image_url, created_at, brand(name), product_category!inner(category_id, category(name)), product_variant(id, name, sku, stock, price_adjustment, attributes)'
		: 'id, name, slug, sku, is_published, image_url, created_at, brand(name), product_category(category_id, category(name)), product_variant(id, name, sku, stock, price_adjustment, attributes)'

	let query = supabase
		.from('product')
		.select(selectStr, { count: 'exact' })
		.order('created_at', { ascending: false })

	if (q) {
		const escapedQ = q.replace(/[\\%_]/g, '\\$&')
		query = query.or(`name.ilike.%${escapedQ}%,sku.ilike.%${escapedQ}%`)
	}
	if (brandsArr.length > 0) {
		query = query.in('brand_id', brandsArr)
	}
	if (categoriesArr.length > 0) {
		query = query.in('product_category.category_id', categoriesArr)
	}

	const start = (pageNum - 1) * perPageNum
	const end = start + perPageNum - 1

	const { data, error, count } = await query.range(start, end)

	if (error) {
		logger.error('AdminInventoryPage', 'Error al cargar productos', { error: error.message })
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
			<InventoryHubClient products={products} categories={categoriesOptions} brands={brandsOptions} totalCount={count || 0} pagination={{ page: pageNum, perPage: perPageNum, total: count || 0 }} />
		</div>
	)
}
