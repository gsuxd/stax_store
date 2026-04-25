import ProductCard from '@/components/storefront/ProductCard'
import { createClient } from '@/lib/supabase/server'
import { Bike, Flower2, Gift, HeartPulse, House, MessageCircle, ShieldCheck, Sparkles, Stars, ShoppingBag, Baby, Droplets } from 'lucide-react'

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
  const featuredProducts = publishedProducts.slice(0, 8)
  const recentProducts = [...publishedProducts].reverse().slice(0, 4)
  const categories = [
    { name: 'Ropa', count: '+1,200 productos', icon: ShoppingBag },
    { name: 'Belleza', count: '+850 productos', icon: Sparkles },
    { name: 'Hogar', count: '+960 productos', icon: House },
    { name: 'Bebes', count: '+430 productos', icon: Baby },
    { name: 'Deportes', count: '+720 productos', icon: Bike },
    { name: 'Mascotas', count: '+310 productos', icon: HeartPulse },
    { name: 'Bienestar', count: '+540 productos', icon: Flower2 },
    { name: 'Regalos', count: '+280 productos', icon: Gift },
    { name: 'Calzado', count: '+680 productos', icon: ShieldCheck },
    { name: 'Cuidado personal', count: '+490 productos', icon: Droplets },
  ]

  return (
    <section>
      <section className="stx-hero">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:px-6">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/12 px-4 py-1.5 text-xs font-semibold tracking-[0.05em] text-white">
              <Stars className="h-3.5 w-3.5" /> Nueva temporada
            </p>
            <h1 className="mt-4 max-w-xl text-[clamp(1.95rem,3.6vw,3rem)] font-black leading-none tracking-[-0.045em] text-white">
              Todo lo que amas,
              <br />
              <span className="text-[#D5ECFF]">al mejor precio</span>
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-white/72 sm:text-base sm:leading-7">
              Ropa, belleza, hogar y más - todo en un solo lugar con envío rápido a tu puerta.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" className="inline-flex h-11 items-center justify-center rounded-full bg-white px-7 text-sm font-semibold text-[#191970] shadow-[0_10px_24px_rgba(0,0,0,0.22)] transition duration-200 hover:bg-[#EAF2FF] hover:text-[#0F2F66] hover:shadow-[0_12px_28px_rgba(0,0,0,0.24)]">
                Ver colección ›
              </button>
              <button type="button" className="inline-flex h-11 items-center justify-center rounded-full border border-white/50 bg-white/10 px-7 text-sm font-semibold text-white transition duration-200 hover:bg-white/15 hover:shadow-[0_12px_28px_rgba(255,255,255,0.08)]">
                Ofertas del día
              </button>
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <div className="stx-hero-card text-(--primary)">
              <ShoppingBag className="h-8 w-8 text-[#202020]" />
              <p className="mt-2 text-4xl font-black leading-none">-40%</p>
              <p className="text-[10px] font-bold tracking-[0.08em] text-[#303030]">EN TEMPORADA</p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2">
            <span className="h-2 w-6 rounded-sm bg-white" />
            <span className="h-2 w-2 rounded-full bg-white/40" />
            <span className="h-2 w-2 rounded-full bg-white/40" />
          </div>
        </div>
      </section>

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
                <category.icon className="h-5 w-5" />
              </span>
              <span className="mt-2 text-sm font-semibold text-[#111827]">{category.name}</span>
              <span className="text-[11px] leading-4 text-[#8A8A8A]">{category.count}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-9 grid w-full max-w-7xl gap-4 px-5 lg:grid-cols-[2fr_1fr]">
        <article className="relative overflow-hidden rounded-2xl bg-[linear-gradient(120deg,#1A3A6B_0%,var(--primary)_100%)] p-7 text-white">
          <p className="text-xs font-bold uppercase tracking-wide text-white/80">Semana de Belleza</p>
          <h3 className="mt-2 max-w-md text-[1.25rem] font-black leading-tight text-white sm:text-[1.45rem]">
            Hasta 50% en
            <br />
            tu rutina favorita
          </h3>
          <p className="mt-2 text-sm text-white/75">Skincare, maquillaje y más marcas premium</p>
              <button type="button" className="mt-5 inline-flex h-10 items-center rounded-xl bg-(--primary) px-4 text-sm font-semibold text-white shadow-(--shadow-primary) transition duration-200 hover:bg-(--primary-dark) hover:shadow-[0_12px_28px_rgba(0,71,171,0.22)]">
            Ver ofertas ›
          </button>
        </article>
        <div className="grid gap-4">
          <article className="stx-hover-lift-sm rounded-2xl bg-[#DFF5F8] p-5">
            <h4 className="text-base font-bold text-[#111827] sm:text-[1.05rem]">Renueva tu hogar</h4>
            <p className="mt-1 text-sm text-[#4A4A4A]">Deco, textiles y más</p>
            <button type="button" className="mt-3 text-sm font-semibold text-(--primary)">Explorar ›</button>
          </article>
          <article className="stx-hover-lift-sm rounded-2xl bg-[#E8F4FB] p-5">
            <h4 className="text-base font-bold text-[#111827] sm:text-[1.05rem]">Nuevos arrivals</h4>
            <p className="mt-1 text-sm text-[#4A4A4A]">Calzado temporada</p>
            <button type="button" className="mt-3 text-sm font-semibold text-(--primary)">Ver colección ›</button>
          </article>
        </div>
      </section>

      <section className="mx-auto mt-10 w-full max-w-7xl px-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[1.45rem] font-black tracking-[-0.035em] text-[#101010]">Lo más vendido</h2>
          <button type="button" className="text-sm font-semibold text-(--primary)">Ver todo ›</button>
        </div>
        {featuredProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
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
