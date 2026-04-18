import Link from 'next/link'
import { SlidersHorizontal } from 'lucide-react'
import ProductCard from '@/components/storefront/ProductCard'
import { createClient } from '@/lib/supabase/server'

export default async function ListingPage() {
  const supabase = await createClient()

  const { data: products, error } = await supabase
    .from('product')
    .select('*')
    .eq('is_published', true)

  if (error) {
    return (
      <section className="mx-auto mt-8 w-full max-w-7xl rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
        No se pudo cargar el catalogo.
      </section>
    )
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-6">
      <div className="mb-4 flex items-center gap-2 text-xs text-[#8A8A8A]">
        <Link href="/" className="font-semibold text-[#0047AB]">
          Inicio
        </Link>
        <span>›</span>
        <span>Ropa y Moda</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="rounded-2xl border border-[#D3D3D3] bg-white p-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 font-[var(--font-display)] text-lg font-black text-[#1C1C1C]">
              <SlidersHorizontal className="h-4 w-4" /> Filtros
            </h2>
            <button type="button" className="text-xs font-semibold text-[#0047AB]">
              Limpiar
            </button>
          </div>

          <div className="space-y-4 text-sm text-[#4A4A4A]">
            <div>
              <h3 className="mb-2 font-bold text-[#1C1C1C]">Precio</h3>
              <input type="range" min={0} max={500} defaultValue={250} className="w-full accent-[#0047AB]" />
              <div className="mt-1 flex items-center justify-between text-xs text-[#8A8A8A]">
                <span>$0</span>
                <span>$250</span>
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-bold text-[#1C1C1C]">Marca</h3>
              <div className="space-y-2 text-xs">
                <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Zara</label>
                <label className="flex items-center gap-2"><input type="checkbox" /> H&M</label>
                <label className="flex items-center gap-2"><input type="checkbox" /> Mango</label>
                <label className="flex items-center gap-2"><input type="checkbox" /> Nike</label>
              </div>
            </div>
          </div>
        </aside>

        <div>
          <div className="mb-4 rounded-2xl border border-[#D3D3D3] bg-white p-4">
            <h1 className="font-[var(--font-display)] text-2xl font-black text-[#1C1C1C]">Ropa y Moda</h1>
            <p className="mt-1 text-sm text-[#8A8A8A]">
              <strong>{products?.length ?? 0}</strong> resultados para "vestidos verano"
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {(products ?? []).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
