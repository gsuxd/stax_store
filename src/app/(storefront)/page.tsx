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
      <section className="mx-auto mt-8 w-full max-w-[1240px] rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
        No se pudieron cargar los productos publicados.
      </section>
    )
  }

  const publishedProducts = products ?? []
  const featuredProducts = publishedProducts.slice(0, 8)
  const recentProducts = [...publishedProducts].reverse().slice(0, 4)

  return (
    <section>
      <div className="mx-auto w-full max-w-7xl px-5 pt-3">
        <section className="relative overflow-hidden rounded-3xl bg-linear-to-r from-[#111827] via-[#1f2937] to-[#111827] px-6 py-10 text-white sm:px-10 sm:py-14">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#E8272A]/20 blur-2xl" />
          <div className="absolute -bottom-20 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-white/10 blur-3xl" />
          <div className="relative grid gap-8 md:grid-cols-2 md:items-center">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                <Stars className="h-3.5 w-3.5" /> Nueva temporada
              </p>
              <h1 className="mt-4 text-4xl font-black leading-tight tracking-[-0.02em] sm:text-5xl">
                Todo lo que amas,
                <br />
                al mejor precio
              </h1>
              <p className="mt-4 max-w-xl text-sm text-white/80 sm:text-base">
                Ropa, belleza, hogar y más - todo en un solo lugar con envío rápido a tu puerta.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" className="inline-flex h-11 items-center justify-center rounded-xl bg-[#E8272A] px-5 text-sm font-semibold text-white transition hover:bg-[#cf2023]">
                  Ver colección ›
                </button>
                <button type="button" className="inline-flex h-11 items-center justify-center rounded-xl border border-white/40 bg-white/10 px-5 text-sm font-semibold text-white transition hover:bg-white/20">
                  Ofertas del día
                </button>
              </div>
            </div>

            <div className="flex justify-center md:justify-end">
              <div className="flex h-40 w-40 flex-col items-center justify-center rounded-[26px] bg-white/10 text-center backdrop-blur">
                <ShoppingBag className="h-8 w-8 text-white" />
                <p className="mt-2 text-3xl font-black">-40%</p>
                <p className="text-[11px] font-semibold tracking-wide text-white/80">EN TEMPORADA</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-4 border-y border-[#D3D3D3] bg-white">
        <div className="mx-auto flex h-12 w-full max-w-7xl items-center gap-2 px-5 text-sm">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#25D366] text-white">
            <MessageCircle className="h-4 w-4" />
          </span>
          <strong className="text-[#111827]">Asesoria por WhatsApp</strong>
          <span className="text-[#6b7280]">Compra guiada con agente</span>
        </div>
      </div>

      <section className="mx-auto mt-9 w-full max-w-7xl px-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-black tracking-tight text-[#101010]">Explorar categorías</h2>
          <button type="button" className="text-sm font-semibold text-[#E8272A]">Ver todo ›</button>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {[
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
          ].map((category) => (
            <button
              key={category.name}
              type="button"
              className="flex flex-col items-start rounded-2xl border border-[#e5e7eb] bg-white p-4 text-left transition hover:border-[#d6d6d6] hover:shadow-sm"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f3f4f6] text-[#4b5563]">
                <category.icon className="h-4 w-4" />
              </span>
              <span className="mt-3 text-sm font-semibold text-[#111827]">{category.name}</span>
              <span className="text-xs text-[#6b7280]">{category.count}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-9 grid w-full max-w-7xl gap-4 px-5 lg:grid-cols-3">
        <article className="rounded-3xl bg-linear-to-br from-[#ffe4e6] to-[#fff1f2] p-6 lg:col-span-2">
          <p className="text-xs font-bold uppercase tracking-wide text-[#E8272A]">Semana de Belleza</p>
          <h3 className="mt-2 text-3xl font-black leading-tight text-[#111827]">
            Hasta 50% en
            <br />
            tu rutina favorita
          </h3>
          <p className="mt-2 text-sm text-[#6b7280]">Skincare, maquillaje y más marcas premium</p>
          <button type="button" className="mt-5 inline-flex h-10 items-center rounded-xl bg-[#E8272A] px-4 text-sm font-semibold text-white">
            Ver ofertas ›
          </button>
        </article>
        <div className="grid gap-4">
          <article className="rounded-2xl bg-[#f8fafc] p-5">
            <h4 className="text-lg font-bold text-[#111827]">Renueva tu hogar</h4>
            <p className="mt-1 text-sm text-[#6b7280]">Deco, textiles y más</p>
            <button type="button" className="mt-3 text-sm font-semibold text-[#E8272A]">Explorar ›</button>
          </article>
          <article className="rounded-2xl bg-[#f8fafc] p-5">
            <h4 className="text-lg font-bold text-[#111827]">Nuevos arrivals</h4>
            <p className="mt-1 text-sm text-[#6b7280]">Calzado temporada</p>
            <button type="button" className="mt-3 text-sm font-semibold text-[#E8272A]">Ver colección ›</button>
          </article>
        </div>
      </section>

      <section className="mx-auto mt-10 w-full max-w-7xl px-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-black tracking-tight text-[#101010]">Lo más vendido</h2>
          <button type="button" className="text-sm font-semibold text-[#E8272A]">Ver todo ›</button>
        </div>
        {featuredProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d1d5db] bg-white p-10 text-center text-[#6b7280]">
            No hay productos publicados por ahora.
          </div>
        )}
      </section>

      <section className="mt-10 bg-white py-7">
        <div className="mx-auto w-full max-w-7xl px-5">
          <h2 className="text-2xl font-black tracking-tight text-[#101010]">Marcas destacadas</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {['L\'Oréal', 'Zara Home', 'Maybelline', 'Nike', 'IKEA', 'Dove', 'Adidas', 'Pantene', 'Neutrogena', 'H&M', 'Fenty Beauty', 'Sephora'].map((brand) => (
              <span key={brand} className="rounded-full border border-[#e5e7eb] bg-white px-4 py-2 text-sm font-medium text-[#4b5563]">
                {brand}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-9 w-full max-w-7xl px-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-black tracking-tight text-[#101010]">Vistos recientemente</h2>
          <button type="button" className="text-sm font-semibold text-[#E8272A]">Ver historial ›</button>
        </div>
        {recentProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentProducts.map((product) => (
              <ProductCard key={`recent-${product.id}`} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d1d5db] bg-white p-10 text-center text-[#6b7280]">
            Aun no hay historial para mostrar.
          </div>
        )}
      </section>
    </section>
  )
}
