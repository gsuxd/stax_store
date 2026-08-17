import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import ProductCard from '@/components/storefront/ProductCard'
import PromotionBanners from '@/components/storefront/PromotionBanners'
import PromotionCards from '@/components/storefront/PromotionCards'
import { createClient } from '@/lib/supabase/server'
import { getStorefrontCategoryCards } from '@/lib/storefront/categories'
import { MessageCircle } from 'lucide-react'

function PromotionBannersFallback() {
  return (
    <section className="mx-auto mt-6 w-full max-w-7xl px-5">
      <div className="h-80 overflow-hidden rounded-3xl bg-[linear-gradient(135deg,#13233f_0%,#214f8f_55%,#0f172a_100%)] sm:h-95 lg:h-115" />
    </section>
  )
}

function PromotionCardsFallback() {
  return (
    <section aria-label="Tarjetas promocionales" className="mx-auto w-full max-w-7xl px-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-80 animate-pulse rounded-3xl border border-[#e5e7eb] bg-white" />
        ))}
      </div>
    </section>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Inicio',
    description: 'Descubre los mejores productos en Shop Stax. Explora categorías, marcas destacadas y ofertas especiales.',
    openGraph: {
      title: 'Shop Stax — Tu tienda en línea',
      description: 'Descubre los mejores productos en Shop Stax. Explora categorías, marcas destacadas y ofertas especiales.',
      type: 'website',
    },
  }
}

export default async function StorefrontPage() {
  const supabase = await createClient()

  const [productsRes, categories, brandsRes, variantsRes] = await Promise.all([
    supabase
      .from('product')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .limit(12),
    getStorefrontCategoryCards(),
    supabase
      .from('brand')
      .select('id, name, primary_color, logo_url')
      .eq('is_active', true)
      .eq('show_in_storefront', true)
      .order('name', { ascending: true }),
    supabase.from('product_variant').select('product_id, stock'),
  ])

  const { data: products, error } = productsRes
  const brands = brandsRes.data ?? []

  if (error) {
    return (
      <section className="mx-auto mt-8 w-full max-w-7xl rounded-2xl border border-blue-200 bg-blue-50 p-6 text-blue-700">
        No se pudieron cargar los productos publicados.
      </section>
    )
  }

  // 1.3: agregamos el stock por producto para pasar el flag outOfStock al card.
  const stockByProduct = new Map<string, number>()
  for (const variant of variantsRes.data ?? []) {
    if (!variant.product_id) continue
    stockByProduct.set(
      variant.product_id,
      (stockByProduct.get(variant.product_id) ?? 0) + Number(variant.stock ?? 0),
    )
  }

  const publishedProducts = products ?? []
  const recentProducts = [...publishedProducts].reverse().slice(0, 4)

  return (
    <section>
      <Suspense fallback={<PromotionBannersFallback />}>
        <PromotionBanners />
      </Suspense>

      <div className="border-y border-(--border) bg-white px-5">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center gap-3 py-2 text-sm">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#25D366]">
            <MessageCircle className="h-4 w-4" />
          </span>
          <div>
            <p className="font-bold text-[#202020]">Asesoría por WhatsApp</p>
            <p className="text-[#6b7280]">Compra guiada con agente</p>
          </div>
        </div>
      </div>

      <section className="mx-auto mt-10 w-full max-w-7xl px-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="relative pl-3 text-[1.45rem] font-black tracking-[-0.035em] text-[#101010] before:absolute before:left-0 before:top-1/2 before:h-5 before:w-1 before:-translate-y-1/2 before:rounded-full before:bg-(--primary)">
            Explorar categorías
          </h2>
          <button type="button" className="text-sm font-semibold text-(--primary)">
            Ver todo ›
          </button>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-3">
          {categories.map((category) => (
            <Link
              key={category.name}
              href={`/listing?category=${encodeURIComponent(category.id)}`}
              className="stx-hover-card cat-card group flex flex-col items-center gap-2 rounded-2xl border border-(--border) bg-white px-3 py-5 text-center hover:border-(--primary) hover:bg-(--primary-light) transition-colors duration-200"
            >
              <span className="icon-span inline-flex h-10 w-10 items-center justify-center rounded-full bg-(--bg) text-[#343434]">
                <i className={`${category.icon} text-lg cat-emoji`} aria-hidden />
              </span>
              <span className="mt-2 text-sm font-semibold text-[#111827]">{category.name}</span>
              <span className="text-[11px] leading-4 text-[#8A8A8A]">{category.count}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-9 w-full max-w-7xl px-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[1.45rem] font-black tracking-[-0.035em] text-[#101010]">Promociones destacadas</h2>
        </div>
        <Suspense fallback={<PromotionCardsFallback />}>
          <PromotionCards />
        </Suspense>
      </section>

      <section className="mx-auto mt-10 w-full max-w-7xl px-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[1.45rem] font-black tracking-[-0.035em] text-[#101010]">Lo más vendido</h2>
          <button type="button" className="text-sm font-semibold text-(--primary)">
            Ver todo ›
          </button>
        </div>
        {publishedProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {publishedProducts.slice(0, 8).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                outOfStock={(stockByProduct.get(product.id) ?? 0) <= 0}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d1d5db] bg-white p-10 text-center text-sm text-[#6b7280]">
            No hay productos publicados por ahora.
          </div>
        )}
      </section>

      <section className="mt-10 bg-white py-7">
        <div className="mx-auto w-full max-w-7xl px-5">
          <h2 className="text-[1.45rem] font-black tracking-[-0.035em] text-[#101010]">Marcas destacadas</h2>
          <div className="mt-4 flex gap-4 overflow-x-auto pt-2 pb-3 -mx-5 px-5">
            {brands.length > 0 ? (
              brands.map((brand) => (
                <Link
                  key={brand.id}
                  href={`/listing?brand=${encodeURIComponent(brand.id)}`}
                  className="stx-hover-lift group flex shrink-0 flex-col items-center justify-center gap-4 rounded-3xl p-6 w-40 h-40 transition duration-300 hover:scale-105"
                  style={{ backgroundColor: brand.primary_color ?? '#0047AB' }}
                >
                  {brand.logo_url ? (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={brand.logo_url}
                        alt={brand.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                      <span className="text-2xl font-black text-white">
                        {brand.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <span className="text-xs font-bold text-white/90 text-center leading-tight">
                    {brand.name}
                  </span>
                </Link>
              ))
            ) : (
              <p className="text-sm text-[#6b7280]">No hay marcas destacadas por ahora.</p>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-9 w-full max-w-7xl px-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[1.45rem] font-black tracking-[-0.035em] text-[#101010]">Vistos recientemente</h2>
          <button type="button" className="text-sm font-semibold text-(--primary)">
            Ver historial ›
          </button>
        </div>
        {recentProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentProducts.map((product) => (
              <ProductCard
                key={`recent-${product.id}`}
                product={product}
                outOfStock={(stockByProduct.get(product.id) ?? 0) <= 0}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d1d5db] bg-white p-10 text-center text-sm text-[#6b7280]">
            Aun no hay historial para mostrar.
          </div>
        )}
      </section>
    </section>
  )
}
