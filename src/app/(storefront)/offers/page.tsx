import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { ArrowRight, BadgePercent } from 'lucide-react'

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Ofertas y Promociones',
    description: 'Encuentra las mejores ofertas y promociones activas en Shop Stax por producto, categoría o marca.',
    openGraph: {
      title: 'Ofertas y Promociones — Shop Stax',
      description: 'Encuentra las mejores ofertas y promociones activas en Shop Stax por producto, categoría o marca.',
      type: 'website',
    },
  }
}

function formatDiscountType(discountType: string | null, discountValue: number) {
  if (discountType === 'PERCENTAGE') return `${discountValue}% de descuento`
  if (discountType === 'FIXED_AMOUNT') return `$${discountValue.toFixed(2)} de descuento`
  return `${discountValue}`
}

function resolveTargetLabel(
  targetType: string | null,
  targetId: string | null,
  products: Map<string, { name: string; slug: string }>,
  categories: Map<string, string>,
  brands: Map<string, string>,
) {
  if (!targetId) return 'Sin objetivo'
  if (targetType === 'CATEGORY') return categories.get(targetId) ?? 'Categoría'
  if (targetType === 'BRAND') return brands.get(targetId) ?? 'Marca'
  return products.get(targetId)?.name ?? 'Producto'
}

function resolveOfferHref(
  targetType: string | null,
  targetId: string | null,
  products: Map<string, { name: string; slug: string }>,
) {
  if (!targetId) return '/listing'
  if (targetType === 'CATEGORY') return `/listing?category=${encodeURIComponent(targetId)}`
  if (targetType === 'BRAND') return `/listing?brand=${encodeURIComponent(targetId)}`

  const product = products.get(targetId)
  return product?.slug ? `/product/${encodeURIComponent(product.slug)}` : '/listing'
}

export default async function OffersPage() {
  const supabase = await createClient()

  const [promotionsRes, productsRes, categoriesRes, brandsRes] = await Promise.all([
    supabase
      .from('promotion')
      .select('id, name, discount_type, discount_value, target_type, target_id, min_price_threshold, start_date, end_date, is_active')
      .eq('is_active', true)
      .order('name', { ascending: true }),
    supabase.from('product').select('id, name, slug').eq('is_published', true),
    supabase.from('category').select('id, name').eq('is_active', true),
    supabase.from('brand').select('id, name').eq('is_active', true),
  ])

  const promotions = promotionsRes.data ?? []
  const products = new Map((productsRes.data ?? []).map((item) => [item.id, { name: item.name, slug: item.slug }]))
  const categories = new Map((categoriesRes.data ?? []).map((item) => [item.id, item.name]))
  const brands = new Map((brandsRes.data ?? []).map((item) => [item.id, item.name]))

  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-8">
      <div className="rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)] lg:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">Ofertas</p>
            <h1 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-3xl font-black tracking-[-0.04em] text-[#111827] sm:text-4xl">
              Promociones activas
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#6b7280]">
              Encuentra las ofertas activas por producto, categoría o marca. Si una promoción te interesa, puedes ir al catálogo o a la página del producto.
            </p>
          </div>
          <div className="rounded-full border border-[#d1d5db] bg-[#f8fafc] px-3 py-1 text-xs font-semibold text-[#111827]">
            {promotions.length} ofertas activas
          </div>
        </div>
      </div>

      <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {promotions.length > 0 ? (
          promotions.map((promotion) => {
            const targetLabel = resolveTargetLabel(promotion.target_type, promotion.target_id, products, categories, brands)
            const offerHref = resolveOfferHref(promotion.target_type, promotion.target_id, products)
            return (
              <article key={promotion.id} className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-5 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0047AB] px-3 py-1 text-xs font-semibold text-white">
                    <BadgePercent className="h-3.5 w-3.5" /> Oferta
                  </span>
                  <span className="text-xs font-semibold text-[#8A8A8A]">{formatDiscountType(promotion.discount_type, promotion.discount_value)}</span>
                </div>

                <h2 className="mt-4 text-xl font-black tracking-[-0.03em] text-[#111827]">{promotion.name}</h2>
                <p className="mt-2 text-sm text-[#6b7280]">Aplica a {targetLabel}</p>

                <div className="mt-4 flex flex-wrap gap-2 text-xs text-[#4B5563]">
                  {promotion.min_price_threshold != null ? <span className="rounded-full bg-[#f8fafc] px-3 py-1">Mínimo: ${promotion.min_price_threshold.toFixed(2)}</span> : null}
                  {promotion.start_date ? <span className="rounded-full bg-[#f8fafc] px-3 py-1">Inicio: {new Date(promotion.start_date).toLocaleDateString('es-VE')}</span> : null}
                  {promotion.end_date ? <span className="rounded-full bg-[#f8fafc] px-3 py-1">Fin: {new Date(promotion.end_date).toLocaleDateString('es-VE')}</span> : null}
                </div>

                <div className="mt-5 flex items-center gap-3">
                  <Link href={offerHref} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0047AB] px-4 text-sm font-semibold text-white transition hover:bg-[#191970]">
                    {promotion.target_type === 'CATEGORY'
                      ? 'Ver categoría'
                      : promotion.target_type === 'BRAND'
                        ? 'Ver marca'
                        : 'Ver producto'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            )
          })
        ) : (
          <div className="rounded-3xl border border-dashed border-[#d1d5db] bg-white p-10 text-center text-sm text-[#6b7280] md:col-span-2 xl:col-span-3">
            No hay ofertas activas por ahora.
          </div>
        )}
      </section>

    </section>
  )
}
