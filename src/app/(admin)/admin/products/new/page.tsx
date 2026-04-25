import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import ProductForm from '@/components/admin/ProductForm'
import type { Database } from '@/types/database.types'

type CategoryOption = Pick<Database['public']['Tables']['category']['Row'], 'id' | 'name'>
type BrandOption = Pick<Database['public']['Tables']['brand']['Row'], 'id' | 'name'>

export default async function NewProductPage() {
	const supabase = await createClient()

	const [categoriesResult, brandsResult] = await Promise.all([
		supabase.from('category').select('id, name').order('name', { ascending: true }),
		supabase.from('brand').select('id, name').order('name', { ascending: true }),
	])

	if (categoriesResult.error || brandsResult.error) {
		return (
			<section className="max-w-4xl mx-auto space-y-6">
				<div className="rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
					<p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">Catalogo</p>
					<h1 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-2xl font-black tracking-[-0.04em] text-[#111827]">
						Agregar Nuevo Producto
					</h1>
					<div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
						No se pudieron cargar categorias y marcas. Intenta nuevamente.
					</div>
				</div>
			</section>
		)
	}

	const categories: CategoryOption[] = categoriesResult.data ?? []
	const brands: BrandOption[] = brandsResult.data ?? []

	return (
		<section className="max-w-4xl mx-auto space-y-6">
			<header className="rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div>
						<p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">Catalogo</p>
						<h1 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-2xl font-black tracking-[-0.04em] text-[#111827]">
							Agregar Nuevo Producto
						</h1>
					</div>

					<Link
						href="/admin/products"
						className="inline-flex h-11 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white px-5 text-sm font-semibold text-[#4A4A4A] transition hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB] disabled:cursor-not-allowed disabled:border-[#e5e7eb] disabled:bg-[#f8fafc] disabled:text-slate-400"
					>
						Volver
					</Link>
				</div>
			</header>

			<ProductForm categories={categories} brands={brands} />
		</section>
	)
}
