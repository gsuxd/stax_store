import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import ProductForm from '@/components/admin/ProductForm'
import AdminHeader from '@/components/ui/AdminHeader'

export default async function NewProductPage() {
	const supabase = await createClient()

	const [brandsRes, categoriesRes] = await Promise.all([
		supabase.from('brand').select('id, name').eq('is_active', true).order('name', { ascending: true }),
		supabase.from('category').select('id, name').eq('is_active', true).order('name', { ascending: true }),
	])

	const brands = brandsRes.data || []
	const categories = categoriesRes.data || []

	return (
		<div className="mx-auto max-w-5xl space-y-6">
			<AdminHeader
				title="Nuevo Producto"
				section="Inventario"
				actionButton={
					<Link
						href="/admin/inventory"
						className="inline-flex h-10 items-center justify-center rounded-xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:bg-[#87CEEB]/35 hover:text-[#0047AB] hover:border-[#0047AB]"
					>
						Volver a inventario
					</Link>
				}
			/>

			<ProductForm brands={brands} categories={categories} />
		</div>
	)
}
