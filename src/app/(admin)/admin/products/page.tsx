import Image from 'next/image'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import supabaseLoader from '@/lib/supabase/image-loader'
import type { Database } from '@/types/database.types'

type ProductRow = Database['public']['Tables']['product']['Row']
type CategoryRow = Database['public']['Tables']['category']['Row']
type ProductImageRow = Pick<Database['public']['Tables']['product_image']['Row'], 'image_url'>

type ProductWithRelations = ProductRow & {
    product_image: ProductImageRow[] | null
    product_category:
    | {
        category: Pick<CategoryRow, 'id' | 'name'> | null
    }[]
    | null
}

function currency(value: number) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2,
    }).format(value)
}

export default async function AdminProductsPage() {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from('product')
        .select(`
            *,
            categories:category(*),
            images:product_image(image_url)
        `)
        .order('created_at', { ascending: false })

    if (error) {
        console.error("🔥 Error real de Supabase:", error.message, error.details, error.hint);
        return (
            <section className="mx-auto max-w-6xl space-y-6">
                <header className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">Catalogo</p>
                    <h1 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl">
                        Productos
                    </h1>
                </header>

                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    No se pudieron cargar los productos. Intenta nuevamente.
                </div>
            </section>
        )
    }

    const products = (data ?? []) as unknown as ProductWithRelations[]

    return (
        <section className="mx-auto max-w-6xl space-y-6">
            <header className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">Catalogo</p>
                        <h1 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl">
                            Productos
                        </h1>
                        <p className="mt-2 text-sm text-slate-500">Gestiona productos, imagenes y categorias asociadas.</p>
                    </div>

                    <Link
                        href="/admin/products/new"
                        className="inline-flex h-10 items-center justify-center rounded-xl bg-[#0047AB] px-4 text-sm font-semibold text-white transition duration-200 hover:bg-[#191970]"
                    >
                        Nuevo producto
                    </Link>
                </div>
            </header>

            <div className="overflow-hidden rounded-3xl border border-[#e5e7eb] bg-white shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                        <thead className="bg-slate-50">
                            <tr className="text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                                <th className="px-4 py-3">Imagen</th>
                                <th className="px-4 py-3">Nombre</th>
                                <th className="px-4 py-3">SKU</th>
                                <th className="px-4 py-3">Precio ($)</th>
                                <th className="px-4 py-3">Categorias</th>
                                <th className="px-4 py-3">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                            {products.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                                        No hay productos registrados.
                                    </td>
                                </tr>
                            ) : (
                                products.map((product) => {
                                    const thumbnailUrl = product.product_image?.[0]?.image_url ?? null
                                    const categories = (product.product_category ?? [])
                                        .map((relation) => relation.category)
                                        .filter((category): category is Pick<CategoryRow, 'id' | 'name'> => Boolean(category))

                                    return (
                                        <tr key={product.id} className="transition duration-200 hover:bg-slate-50/70">
                                            <td className="px-4 py-3">
                                                {thumbnailUrl ? (
                                                    <Image
                                                        src={thumbnailUrl}
                                                        alt={product.name}
                                                        loader={supabaseLoader}
                                                        width={48}
                                                        height={48}
                                                        unoptimized
                                                        className="h-12 w-12 rounded-lg object-cover"
                                                    />
                                                ) : (
                                                    <div className="h-12 w-12 rounded-lg bg-slate-100" aria-hidden="true" />
                                                )}
                                            </td>
                                            <td className="px-4 py-3 font-semibold text-slate-800">{product.name}</td>
                                            <td className="px-4 py-3 text-slate-600">{product.sku}</td>
                                            <td className="px-4 py-3 font-semibold text-slate-800">{currency(Number(product.price_usd))}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-1">
                                                    {categories.length === 0 ? (
                                                        <span className="bg-slate-100 text-slate-500 text-xs px-2 py-1 rounded-full">Sin categoria</span>
                                                    ) : (
                                                        categories.map((category) => (
                                                            <span key={`${product.id}-${category.id}`} className="bg-slate-100 text-slate-600 text-xs px-2 py-1 rounded-full">
                                                                {category.name}
                                                            </span>
                                                        ))
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition duration-200 hover:border-slate-300 hover:bg-slate-50"
                                                    >
                                                        Editar
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition duration-200 hover:border-slate-300 hover:bg-slate-50"
                                                    >
                                                        Eliminar
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    )
}
