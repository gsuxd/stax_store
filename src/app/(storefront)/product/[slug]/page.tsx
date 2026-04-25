import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CheckCircle2, ShieldCheck, Star } from 'lucide-react'
import ProductCard from '@/components/storefront/ProductCard'
import ProductActions from '@/components/storefront/ProductActions'
import { createClient } from '@/lib/supabase/server'

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: product } = await supabase
    .from('product')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle()

  if (!product) {
    notFound()
  }

  const { data: related } = await supabase
    .from('product')
    .select('*')
    .eq('is_published', true)
    .neq('id', product.id)
    .limit(4)

  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-6">
      <div className="mb-4 flex items-center gap-2 text-xs text-[#8A8A8A]">
        <Link href="/" className="font-semibold text-[#0047AB]">
          Inicio
        </Link>
        <span>›</span>
        <Link href="/listing" className="font-semibold text-[#0047AB]">
          Productos
        </Link>
        <span>›</span>
        <span>{product.name}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="stx-hover-lift rounded-2xl border border-[#D3D3D3] bg-white p-5">
          <div className="flex aspect-square items-center justify-center rounded-2xl bg-[#F4F4F4] text-[#9CA3AF] transition duration-300 hover:bg-[#eef4ff] hover:shadow-[0_12px_28px_rgba(0,71,171,0.08)]">
            <ShieldCheck className="h-16 w-16" />
          </div>
        </div>

        <div className="stx-hover-lift rounded-2xl border border-[#D3D3D3] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[#0047AB]">SKU: {product.sku}</p>
          <h1 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-3xl font-black leading-tight text-[#1C1C1C]">
            {product.name}
          </h1>

          <div className="mt-3 inline-flex items-center gap-1 text-sm text-[#6B7280]">
            <span className="inline-flex text-[#F5A623]">
              <Star className="h-4 w-4 fill-current" />
              <Star className="h-4 w-4 fill-current" />
              <Star className="h-4 w-4 fill-current" />
              <Star className="h-4 w-4 fill-current" />
              <Star className="h-4 w-4 fill-current" />
            </span>
            <span>4.8 (312 reseñas)</span>
          </div>

          <p className="mt-4 text-4xl font-black text-[#1C1C1C]">
            {new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: 'USD',
              maximumFractionDigits: 2,
            }).format(Number(product.price_usd))}
          </p>

          <p className="mt-3 text-sm text-[#4A4A4A]">
            {product.description ?? 'Producto premium seleccionado para tu estilo de vida.'}
          </p>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#E8F8EE] px-3 py-1 text-xs font-semibold text-[#27AE60]">
            <CheckCircle2 className="h-3.5 w-3.5" /> En stock
          </div>

          <div className="mt-5">
            <ProductActions product={product} />
          </div>
        </div>
      </div>

      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 style={{ fontFamily: 'var(--font-display)' }} className="text-2xl font-black text-[#1C1C1C]">Tambien te puede gustar</h2>
          <Link href="/listing" className="text-sm font-semibold text-[#0047AB] transition duration-200 hover:text-[#191970]">
            Ver todo ›
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(related ?? []).map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </section>
  )
}
