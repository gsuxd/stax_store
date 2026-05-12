import { Suspense } from 'react'
import ProductCard from '@/components/storefront/ProductCard'
import PromotionBanners from '@/components/storefront/PromotionBanners'
import PromotionCards from '@/components/storefront/PromotionCards'
import { createClient } from '@/lib/supabase/server'
import { Bike, Flower2, Gift, HeartPulse, House, MessageCircle, ShieldCheck, Sparkles, ShoppingBag, Baby, Droplets } from 'lucide-react'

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

export default async function StorefrontPage() {
  const supabase = await createClient()

  const { data: products, error } = await supabase
    .from('product')
    .select('*')
    .eq('is_published', true)

  if (error) {
    return (
      <section className="mx-auto mt-8 w-full max-w-7xl rounded-2xl border border-blue-200 bg-blue-50 p-6 text-blue-700">
        No se pudieron cargar los productos publicados.
      </section>
    )
  }

  const publishedProducts = products ?? []
  const recentProducts = [...publishedProducts].reverse().slice(0, 4)
  const categories = [
    { name: 'Ropa', count: '+1,200 productos', icon: 'ri-shopping-bag-line', is_featured: true },
    { name: 'Belleza', count: '+850 productos', icon: 'ri-sparkling-line', is_featured: true },
    { name: 'Hogar', count: '+960 productos', icon: 'ri-home-4-line', is_featured: false },
    { name: 'Bebes', count: '+430 productos', icon: 'ri-baby-line', is_featured: false },
    { name: 'Deportes', count: '+720 productos', icon: 'ri-bike-line', is_featured: false },
    { name: 'Mascotas', count: '+310 productos', icon: 'ri-heart-pulse-line', is_featured: false },
    { name: 'Bienestar', count: '+540 productos', icon: 'ri-flower-line', is_featured: false },
    { name: 'Regalos', count: '+280 productos', icon: 'ri-gift-line', is_featured: false },
    { name: 'Calzado', count: '+680 productos', icon: 'ri-shield-check-line', is_featured: false },
    { name: 'Cuidado personal', count: '+490 productos', icon: 'ri-droplet-line', is_featured: false },
  ]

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
          <button type="button" className="text-sm font-semibold text-(--primary)">Ver todo ›</button>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-3">
          {categories.map((category) => (
            <button
              key={category.name}
              type="button"
              className="stx-hover-card group flex flex-col items-center gap-2 rounded-2xl border border-(--border) bg-white px-3 py-5 text-center"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-(--bg) text-[#343434] transition duration-300 group-hover:scale-[1.18] group-hover:-rotate-6">
                <i className={`${category.icon} text-lg`} aria-hidden />
              </span>
              <span className="mt-2 text-sm font-semibold text-[#111827]">{category.name}</span>
              <span className="text-[11px] leading-4 text-[#8A8A8A]">{category.count}</span>
              {category.is_featured ? (
                <span className="mt-2 rounded-full bg-[#FFF6E5] px-2 py-1 text-[11px] font-semibold text-[#A16207]">Destacado</span>
              ) : null}
            </button>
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
          <button type="button" className="text-sm font-semibold text-(--primary)">Ver todo ›</button>
        </div>
        {publishedProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {publishedProducts.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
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
          <div className="mt-4 flex flex-wrap gap-2">
            {['L\'Oréal', 'Zara Home', 'Maybelline', 'Nike', 'IKEA', 'Dove', 'Adidas', 'Pantene', 'Neutrogena', 'H&M', 'Fenty Beauty', 'Sephora'].map((brand) => (
              <span key={brand} className="rounded-full border border-(--border) bg-white px-4 py-2 text-sm font-medium text-[#4b5563]">
                {brand}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-9 w-full max-w-7xl px-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[1.45rem] font-black tracking-[-0.035em] text-[#101010]">Vistos recientemente</h2>
          <button type="button" className="text-sm font-semibold text-(--primary)">Ver historial ›</button>
        </div>
        {recentProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentProducts.map((product) => (
              <ProductCard key={`recent-${product.id}`} product={product} />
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
