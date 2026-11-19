'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Check,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react'

type DemoProduct = {
  id: string
  name: string
  category: string
  price: number
  previousPrice?: number
  color: string
  accent: string
  icon: string
}

const products: DemoProduct[] = [
  {
    id: 'aurora-everyday-tote',
    name: 'Aurora Everyday Tote',
    category: 'Accesorios',
    price: 42,
    previousPrice: 58,
    color: 'bg-[#e9e1d5]',
    accent: 'text-[#7c5d3c]',
    icon: '◒',
  },
  {
    id: 'linen-cloud-shirt',
    name: 'Linen Cloud Shirt',
    category: 'Moda',
    price: 36,
    color: 'bg-[#dce7e5]',
    accent: 'text-[#47736e]',
    icon: '✦',
  },
  {
    id: 'terra-ceramic-set',
    name: 'Terra Ceramic Set',
    category: 'Hogar',
    price: 29,
    color: 'bg-[#ead8d0]',
    accent: 'text-[#9b5b4b]',
    icon: '◌',
  },
  {
    id: 'glow-ritual-kit',
    name: 'Glow Ritual Kit',
    category: 'Bienestar',
    price: 24,
    previousPrice: 32,
    color: 'bg-[#e5e0ef]',
    accent: 'text-[#76619b]',
    icon: '✧',
  },
  {
    id: 'moss-daily-sneakers',
    name: 'Moss Daily Sneakers',
    category: 'Moda',
    price: 64,
    color: 'bg-[#dfe5d6]',
    accent: 'text-[#5d734f]',
    icon: '⌁',
  },
  {
    id: 'nova-desk-lamp',
    name: 'Nova Desk Lamp',
    category: 'Hogar',
    price: 48,
    color: 'bg-[#e7e1d3]',
    accent: 'text-[#a27d3f]',
    icon: '☼',
  },
]

const categories = ['Todo', 'Moda', 'Hogar', 'Accesorios', 'Bienestar']

function formatPrice(value: number) {
  return `$${value.toFixed(2)}`
}

export default function DemoPage() {
  const [activeCategory, setActiveCategory] = useState('Todo')
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState<Record<string, number>>({})
  const [isCartOpen, setIsCartOpen] = useState(false)

  useEffect(() => {
    document.title = 'Núcleo Market | Demo'
  }, [])

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return products.filter((product) => {
      const matchesCategory = activeCategory === 'Todo' || product.category === activeCategory
      const matchesQuery =
        !normalizedQuery ||
        `${product.name} ${product.category}`.toLowerCase().includes(normalizedQuery)

      return matchesCategory && matchesQuery
    })
  }, [activeCategory, query])

  const cartItems = products.filter((product) => cart[product.id])
  const cartCount = Object.values(cart).reduce((total, quantity) => total + quantity, 0)
  const cartTotal = cartItems.reduce((total, product) => total + product.price * cart[product.id], 0)

  const updateCart = (productId: string, change: number) => {
    setCart((currentCart) => {
      const nextQuantity = (currentCart[productId] ?? 0) + change

      if (nextQuantity <= 0) {
        const nextCart = { ...currentCart }
        delete nextCart[productId]
        return nextCart
      }

      return { ...currentCart, [productId]: nextQuantity }
    })
  }

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#18221e]">
      <div className="border-b border-[#dce3dc] bg-[#e7f2e7] px-5 py-2 text-center text-xs font-semibold tracking-wide text-[#376044]">
        <Sparkles className="mr-1 inline h-3.5 w-3.5" />
        Catálogo de demostración · datos locales, sin conexión a servicios externos
      </div>

      <header className="sticky top-0 z-30 border-b border-[#e7e6e0] bg-[#f7f6f2]/95 backdrop-blur">
        <div className="mx-auto flex h-20 w-full max-w-7xl items-center gap-6 px-5">
          <a href="/demo" className="shrink-0 text-xl font-black tracking-[-0.06em]">
            NÚCLEO<span className="text-[#638b68]">.</span>
          </a>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-[#627069] md:flex">
            <a href="#catalogo" className="transition hover:text-[#18221e]">Catálogo</a>
            <a href="#historia" className="transition hover:text-[#18221e]">Nuestra esencia</a>
          </nav>

          <label className="relative ml-auto hidden max-w-sm flex-1 lg:block">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#89958d]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar en el catálogo..."
              className="h-11 w-full rounded-full border border-[#dfe5df] bg-white pl-11 pr-4 text-sm outline-none transition focus:border-[#638b68]"
            />
          </label>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative inline-flex h-11 items-center gap-2 rounded-full bg-[#18221e] px-4 text-sm font-bold text-white transition hover:bg-[#36523d]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Mi bolsa</span>
            {cartCount > 0 ? (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c4e6c6] px-1 text-[11px] text-[#23412a]">
                {cartCount}
              </span>
            ) : null}
          </button>
        </div>
      </header>

      <section className="mx-auto grid w-full max-w-7xl gap-10 px-5 pb-16 pt-14 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:pt-20">
        <div>
          <p className="mb-5 text-xs font-black uppercase tracking-[0.24em] text-[#638b68]">Curaduría cotidiana</p>
          <h1 className="max-w-2xl text-5xl font-black leading-[0.95] tracking-[-0.07em] sm:text-7xl">
            Objetos que hacen espacio para lo esencial.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-[#627069]">
            Una selección tranquila de piezas para vestir, habitar y disfrutar tus días.
          </p>
          <a
            href="#catalogo"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#638b68] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#4d7453]"
          >
            Explorar colección
            <ChevronRight className="h-4 w-4" />
          </a>
        </div>

        <div className="relative overflow-hidden rounded-[2rem] bg-[#dbe8db] p-8 sm:p-12">
          <div className="absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[#b9d5bd]" />
          <div className="absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-[#f0d7b8]" />
          <div className="relative flex min-h-75 flex-col justify-between rounded-3xl border border-white/60 bg-white/45 p-7 backdrop-blur-sm">
            <div className="flex items-start justify-between">
              <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-bold text-[#55705a]">Selección 01</span>
              <span className="text-4xl text-[#55705a]">✳</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#55705a]">Nuevos rituales</p>
              <p className="mt-2 max-w-xs text-3xl font-black leading-tight tracking-[-0.05em] text-[#24352a]">
                Pequeños cambios, grandes sensaciones.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="catalogo" className="mx-auto w-full max-w-7xl scroll-mt-24 px-5 pb-20">
        <div className="flex flex-col justify-between gap-5 border-t border-[#e1e4df] pt-8 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-[#638b68]">Favoritos de la comunidad</p>
            <h2 className="mt-1 text-3xl font-black tracking-[-0.06em]">Descubre algo nuevo</h2>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                  activeCategory === category
                    ? 'bg-[#18221e] text-white'
                    : 'border border-[#dce3dc] bg-white text-[#627069] hover:border-[#638b68]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProducts.map((product) => (
            <article key={product.id} className="group overflow-hidden rounded-3xl border border-[#e4e6e1] bg-white">
              <div className={`relative flex aspect-[1.12] items-center justify-center ${product.color}`}>
                <span className={`text-[8rem] font-black tracking-[-0.2em] transition duration-500 group-hover:scale-110 ${product.accent}`}>
                  {product.icon}
                </span>
                <button type="button" aria-label={`Guardar ${product.name}`} className="absolute right-4 top-4 rounded-full bg-white/75 p-2.5 text-[#627069] backdrop-blur transition hover:text-[#b36565]">
                  <Heart className="h-4 w-4" />
                </button>
                {product.previousPrice ? (
                  <span className="absolute left-4 top-4 rounded-full bg-[#18221e] px-3 py-1 text-xs font-bold text-white">
                    Oferta
                  </span>
                ) : null}
              </div>
              <div className="p-5">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#8b9790]">{product.category}</p>
                <Link href={`/product/${product.id}`} className="mt-2 block text-lg font-bold transition hover:text-[#638b68]">
                  {product.name}
                </Link>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-black">{formatPrice(product.price)}</span>
                    {product.previousPrice ? <span className="text-sm text-[#9ba49e] line-through">{formatPrice(product.previousPrice)}</span> : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => updateCart(product.id, 1)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#edf4ed] px-4 text-sm font-bold text-[#426649] transition hover:bg-[#dcebdc]"
                  >
                    <Plus className="h-4 w-4" />
                    Añadir
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="historia" className="border-y border-[#e1e4df] bg-[#edf3ed] px-5 py-16 text-center">
        <Check className="mx-auto h-7 w-7 text-[#638b68]" />
        <h2 className="mx-auto mt-4 max-w-xl text-3xl font-black tracking-[-0.06em]">Diseñado para sentirse simple.</h2>
        <p className="mx-auto mt-4 max-w-lg leading-7 text-[#627069]">
          Una experiencia de compra clara, amable y enfocada en lo que importa.
        </p>
      </section>

      {isCartOpen ? (
        <div className="fixed inset-0 z-50 bg-[#18221e]/30" onClick={() => setIsCartOpen(false)}>
          <aside
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-[#f7f6f2] p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#dfe5df] pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#638b68]">Resumen</p>
                <h2 className="mt-1 text-2xl font-black">Tu bolsa</h2>
              </div>
              <button type="button" aria-label="Cerrar bolsa" onClick={() => setIsCartOpen(false)} className="rounded-full p-2 hover:bg-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto py-6">
              {cartItems.length ? cartItems.map((product) => (
                <div key={product.id} className="flex items-center gap-3 rounded-2xl bg-white p-3">
                  <div className={`flex h-16 w-16 items-center justify-center rounded-xl text-3xl ${product.color} ${product.accent}`}>{product.icon}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{product.name}</p>
                    <p className="mt-1 text-sm text-[#627069]">{formatPrice(product.price * cart[product.id])}</p>
                  </div>
                  <div className="flex items-center gap-2 rounded-full border border-[#dfe5df] px-2 py-1">
                    <button type="button" aria-label="Reducir cantidad" onClick={() => updateCart(product.id, -1)}><Minus className="h-3.5 w-3.5" /></button>
                    <span className="min-w-4 text-center text-sm font-bold">{cart[product.id]}</span>
                    <button type="button" aria-label="Aumentar cantidad" onClick={() => updateCart(product.id, 1)}><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              )) : (
                <div className="rounded-2xl border border-dashed border-[#cbd6cc] p-8 text-center text-sm text-[#627069]">
                  Tu bolsa está vacía. Agrega algo de la colección.
                </div>
              )}
            </div>

            <div className="border-t border-[#dfe5df] pt-5">
              <div className="flex items-center justify-between text-lg font-black">
                <span>Total</span>
                <span>{formatPrice(cartTotal)}</span>
              </div>
              <button type="button" className="mt-4 w-full rounded-full bg-[#18221e] py-3.5 text-sm font-bold text-white transition hover:bg-[#36523d]">
                Continuar (demo)
              </button>
            </div>
          </aside>
        </div>
      ) : null}
    </main>
  )
}
