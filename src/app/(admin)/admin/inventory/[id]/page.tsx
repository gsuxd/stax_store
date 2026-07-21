import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import ProductForm from '@/components/admin/ProductForm'

function EditProductSkeleton() {
	return (
		<div className="mx-auto max-w-5xl space-y-6">
			<div className="h-8 w-48 animate-pulse rounded-lg bg-slate-200" />
			<div className="h-96 animate-pulse rounded-2xl bg-slate-100" />
		</div>
	)
}

async function EditProductLoader({ id }: { id: string }) {
	const supabase = await createClient()

	const [brandsRes, categoriesRes, productRes] = await Promise.all([
		supabase.from('brand').select('id, name').eq('is_active', true).order('name', { ascending: true }),
		supabase.from('category').select('id, name').eq('is_active', true).order('name', { ascending: true }),
		supabase
			.from('product')
			.select('*, product_category(category_id), product_variant(*)')
			.eq('id', id)
			.single(),
	])

	if (productRes.error || !productRes.data) {
		logger.warn('EditProductLoader', 'Producto no encontrado', { productId: id, error: productRes.error?.message })
		notFound()
	}

	const brands = brandsRes.data || []
	const categories = categoriesRes.data || []
	const rawProduct = productRes.data

	// Mapeamos el arreglo de product_category a un simple arreglo de strings para el formulario
	const transformedProduct = {
		...rawProduct,
		categories: rawProduct.product_category?.map((pc: { category_id: string }) => pc.category_id) || [],
		variants: rawProduct.product_variant || [],
	}

	return <ProductForm brands={brands} categories={categories} initialData={transformedProduct} />
}

export default async function EditProductPage({
	params,
}: {
	params: Promise<{ id: string }>
}) {
	const { id } = await params

	return (
		<div className="mx-auto max-w-5xl space-y-6">
			<header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">Inventario</p>
					<h3 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl">
						Editar Producto
					</h3>
				</div>
				<Link
					href="/admin/inventory"
					className="inline-flex h-10 items-center justify-center rounded-xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:bg-[#87CEEB]/35 hover:text-[#0047AB] hover:border-[#0047AB]"
				>
					Volver a inventario
				</Link>
			</header>

			<Suspense fallback={<EditProductSkeleton />}>
				<EditProductLoader id={id} />
			</Suspense>
		</div>
	)
}
