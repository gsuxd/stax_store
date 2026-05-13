'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  ChevronDown,
  Flame,
  Home,
  Menu,
  Search,
  ShoppingBag,
  ShoppingCart,
  UserRound,
} from 'lucide-react'
import useNavbarProductSearch from '@/hooks/useNavbarProductSearch'
import { useCartStore } from '@/store/cartStore'

type NavbarCategory = {
  id: string
  name: string
  slug: string
  icon_class: string | null
  navbar_index: number | null
}

type NavbarProps = {
  categories: NavbarCategory[]
}

function normalizeIconClass(value: string | null) {
  const trimmedValue = value?.trim()
  if (!trimmedValue) return 'ri-price-tag-3-line'
  return trimmedValue.startsWith('ri-') ? trimmedValue : `ri-${trimmedValue.replace(/^ri-?/, '')}`
}

export default function Navbar({ categories }: NavbarProps) {
  const cartItems = useCartStore((state) => state.items)
  const cartItemsCount = cartItems.length
  const [currency, setCurrency] = useState<'USD' | 'Bs'>('USD')
  const [openCurrency, setOpenCurrency] = useState(false)
  const [openProfile, setOpenProfile] = useState(false)
  const [openCart, setOpenCart] = useState(false)
  const cartMenuRef = useRef<HTMLDivElement | null>(null)
  const {
    searchQuery,
    setSearchQuery,
    desktopResults,
    mobileResults,
    isSearching,
    showSuggestions,
    desktopSearchRef,
    mobileSearchRef,
    handleSearch,
    openSuggestionsIfQuery,
    closeSuggestions,
  } = useNavbarProductSearch()
  const searchParams = useSearchParams()
  const activeCategoryId = searchParams.get('category')

  const authorizedCategories = [...categories].sort((left, right) => (left.navbar_index ?? 0) - (right.navbar_index ?? 0))

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (cartMenuRef.current && !cartMenuRef.current.contains(event.target as Node)) {
        setOpenCart(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenCart(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  function formatCartMoney(value: number) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2,
    }).format(value)
  }

  const cartPreviewItems = cartItems.slice(0, 3)

  return (
    <header className="sticky top-0 z-50 border-b border-(--border) bg-white shadow-(--shadow-sm)">
      <div className="mx-auto flex h-(--nav-h) w-full max-w-7xl items-center gap-4 px-5 sm:px-6">
        <button
          type="button"
          aria-label="Abrir menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-(--border) text-(--text-2) transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary) md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link href="/" style={{ fontFamily: 'var(--font-display)' }} className="shrink-0 text-[1.6rem] font-black leading-none tracking-[-0.04em] text-(--primary)">
          Stax<span className="text-[#1C1C1C]">Shop</span>
        </Link>

        <div ref={desktopSearchRef} className="relative hidden max-w-145 flex-1 md:block">
          <form
            className="relative"
          onSubmit={(event) => {
            event.preventDefault()
            handleSearch()
          }}
          >
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-(--text-3)" />
            <input
              type="search"
              placeholder="Buscar ropa, belleza, hogar…"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onFocus={openSuggestionsIfQuery}
              className="h-11 w-full rounded-[30px] border-2 border-(--border) bg-(--bg) pl-10 pr-12 text-sm text-(--text) outline-none transition placeholder:text-(--text-3) focus:border-(--primary) focus:bg-white"
            />
            <button
              type="submit"
              aria-label="Buscar"
              className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-(--primary) text-white transition hover:bg-(--primary-dark)"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {showSuggestions ? (
            <div className="absolute left-0 top-full z-50 mt-2 hidden w-full overflow-hidden rounded-2xl border border-(--border) bg-white shadow-(--shadow-md) md:block">
              {isSearching ? (
                <p className="px-4 py-3 text-sm text-(--text-2)">Buscando...</p>
              ) : desktopResults.length > 0 ? (
                <ul className="divide-y divide-[#f1f5f9]">
                  {desktopResults.map((product) => (
                    <li key={`desktop-${product.id}`}>
                      <Link
                        href={`/product/${product.slug}`}
                        onClick={closeSuggestions}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition duration-200 hover:bg-[#f8fafc]"
                      >
                        <span className="line-clamp-1 font-medium text-[#1C1C1C]">{product.name}</span>
                        <span className="shrink-0 text-xs font-semibold text-[#8A8A8A]">
                          {new Intl.NumberFormat('es-VE', {
                            style: 'currency',
                            currency: 'USD',
                            maximumFractionDigits: 2,
                          }).format(Number(product.price_usd))}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-4 py-3 text-sm text-(--text-2)">No encontramos productos.</p>
              )}

              <button
                type="button"
                onClick={handleSearch}
                className="w-full border-t border-[#f1f5f9] px-4 py-3 text-left text-sm font-semibold text-(--primary) transition duration-200 hover:bg-[#f8fafc]"
              >
                Ver todos los resultados
              </button>
            </div>
          ) : null}
        </div>

        <nav className="ml-auto flex items-center gap-2 sm:gap-4">
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setOpenCurrency((prev) => !prev)
                setOpenProfile(false)
              }}
              className="inline-flex
              h-10 items-center gap-1.5 rounded-[10px]
              px-2 text-sm font-medium text-(--text-2) transition duration-200 hover:bg-(--primary-light) hover:text-(--primary)"
            >
              {currency}
              <ChevronDown className="h-4 w-4" />
            </button>

            {openCurrency ? (
              <div className="absolute right-0 mt-2 w-24 overflow-hidden rounded-[10px] border border-(--border) bg-white shadow-(--shadow-md)">
                <button
                  type="button"
                  onClick={() => {
                    setCurrency('USD')
                    setOpenCurrency(false)
                  }}
                  className="block w-full px-3 py-2 text-left text-xs font-semibold text-(--text-2) transition duration-200 hover:bg-(--primary-light)/35 hover:text-(--primary)"
                >
                  USD
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrency('Bs')
                    setOpenCurrency(false)
                  }}
                  className="block w-full px-3 py-2 text-left text-xs font-semibold text-(--text-2) transition duration-200 hover:bg-(--primary-light)/35 hover:text-(--primary)"
                >
                  Bs
                </button>
              </div>
            ) : null}
          </div>

          <div className="hidden h-8 w-px bg-(--border) sm:block" />

          <div ref={cartMenuRef} className="relative">
            <Link
              href="/cart"
              className="relative inline-flex h-10 flex-col items-center justify-center gap-0.5 rounded-[10px] px-3 text-[11px] font-medium text-[#303030] transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary) md:hidden"
              aria-label="Carrito"
            >
              <ShoppingCart className="h-4.5 w-4.5" />
              <span>Carrito</span>
              <span className="absolute right-0 top-0 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-(--primary) px-1 text-[10px] font-extrabold leading-none text-white">
                {cartItemsCount}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setOpenCart((prev) => !prev)
                setOpenCurrency(false)
                setOpenProfile(false)
              }}
              className="relative hidden h-10 flex-col items-center justify-center gap-0.5 rounded-[10px] px-3 text-[11px] font-medium text-[#303030] transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary) md:inline-flex"
              aria-label="Carrito"
              aria-expanded={openCart}
              aria-haspopup="dialog"
            >
              <ShoppingCart className="h-4.5 w-4.5" />
              <span>Carrito</span>
              <span className="absolute right-0 top-0 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-(--primary) px-1 text-[10px] font-extrabold leading-none text-white">
                {cartItemsCount}
              </span>
            </button>

            {openCart ? (
              <div className="absolute right-0 top-full z-50 mt-2 w-[320px] overflow-hidden rounded-[18px] border border-(--border) bg-white shadow-[0_24px_60px_rgba(15,23,42,0.18)]">
                <div className="border-b border-[#EAEAEA] px-4 py-3">
                  <h2 className="text-sm font-bold text-[#1C1C1C]">Tu carrito</h2>
                </div>

                {cartItemsCount > 0 ? (
                  <div className="divide-y divide-[#EAEAEA]">
                    {cartPreviewItems.map((item) => (
                      <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F4FB] text-[#0047AB]">
                          <ShoppingBag className="h-4.5 w-4.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#1C1C1C]">{item.name}</p>
                          <p className="text-sm font-bold text-[#6B7280]">{formatCartMoney(Number(item.price_usd))}</p>
                        </div>
                      </div>
                    ))}

                    {cartItemsCount > cartPreviewItems.length ? (
                      <div className="px-4 pb-3 text-xs font-semibold text-[#6B7280]">
                        +{cartItemsCount - cartPreviewItems.length} productos más
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="px-4 py-5 text-sm text-[#6B7280]">
                    Tu carrito está vacío.
                  </div>
                )}

                <div className="border-t border-[#EAEAEA] p-4">
                  <Link
                    href="/cart"
                    onClick={() => setOpenCart(false)}
                    className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-(--primary) px-4 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark)"
                  >
                    Ver carrito completo
                  </Link>
                </div>
              </div>
            ) : null}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setOpenProfile((prev) => !prev)
                setOpenCurrency(false)
              }}
              className="inline-flex h-10 flex-col items-center justify-center gap-0.5 rounded-[10px] px-3 text-[11px] font-medium text-[#303030] transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary)"
              aria-label="Perfil"
            >
              <UserRound className="h-4.5 w-4.5" />
              <span>Perfil</span>
            </button>

            {openProfile ? (
              <div className="absolute right-0 mt-2 w-44 overflow-hidden rounded-[10px] border border-(--border) bg-white shadow-(--shadow-md)">
                <button type="button" className="block w-full px-3 py-2 text-left text-xs font-semibold text-(--text-2) transition duration-200 hover:bg-(--red-light)/35 hover:text-(--primary)">
                  Mi perfil
                </button>
                <button type="button" className="block w-full px-3 py-2 text-left text-xs font-semibold text-(--text-2) transition duration-200 hover:bg-(--red-light)/35 hover:text-(--primary)">
                  Favoritos
                </button>
                <button type="button" className="block w-full px-3 py-2 text-left text-xs font-semibold text-(--text-2) transition duration-200 hover:bg-(--red-light)/35 hover:text-(--primary)">
                  Mis compras
                </button>
              </div>
            ) : null}
          </div>
        </nav>
      </div>

      <div ref={mobileSearchRef} className="mx-auto w-full max-w-7xl px-5 pb-3 md:hidden">
        <form
          className="relative"
          onSubmit={(event) => {
            event.preventDefault()
            handleSearch()
          }}
        >
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-(--text-3)" />
          <input
            type="search"
            placeholder="Buscar productos..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onFocus={openSuggestionsIfQuery}
            className="h-11 w-full rounded-[30px] border-2 border-(--border) bg-(--bg) pl-10 pr-12 text-sm text-(--text) outline-none transition placeholder:text-(--text-3) focus:border-(--primary) focus:bg-white"
          />
          <button
            type="submit"
            aria-label="Buscar"
            className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-(--primary) text-white transition hover:bg-(--primary-dark)"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>

        {showSuggestions ? (
          <div className="absolute left-5 right-5 z-50 mt-2 overflow-hidden rounded-2xl border border-(--border) bg-white shadow-(--shadow-md) md:hidden">
            {isSearching ? (
              <p className="px-4 py-3 text-sm text-(--text-2)">Buscando...</p>
            ) : mobileResults.length > 0 ? (
              <ul className="divide-y divide-[#f1f5f9]">
                {mobileResults.map((product) => (
                  <li key={`mobile-${product.id}`}>
                    <Link
                      href={`/product/${product.slug}`}
                      onClick={closeSuggestions}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition duration-200 hover:bg-[#f8fafc]"
                    >
                      <span className="line-clamp-1 font-medium text-[#1C1C1C]">{product.name}</span>
                      <span className="shrink-0 text-xs font-semibold text-[#8A8A8A]">
                        {new Intl.NumberFormat('es-VE', {
                          style: 'currency',
                          currency: 'USD',
                          maximumFractionDigits: 2,
                        }).format(Number(product.price_usd))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-3 text-sm text-(--text-2)">No encontramos productos.</p>
            )}

            <button
              type="button"
              onClick={handleSearch}
              className="w-full border-t border-[#f1f5f9] px-4 py-3 text-left text-sm font-semibold text-(--primary) transition duration-200 hover:bg-[#f8fafc]"
            >
              Ver todos los resultados
            </button>
          </div>
        ) : null}
      </div>

      <div className="border-t border-(--border) bg-white">
        <div className="mx-auto flex h-(--nav-sub-h) w-full max-w-7xl items-center gap-1 overflow-x-auto px-5 text-sm sm:px-6">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-(--primary) px-3.5 py-1.5 text-[13px] font-semibold text-white transition duration-200 hover:bg-(--primary-dark) hover:shadow-[0_10px_24px_rgba(0,71,171,0.18)]"
          >
            <Home className="h-4 w-4" /> Inicio
          </Link>
          {authorizedCategories.map((category) => (
            <Link
              key={category.id}
              href={`/listing?category=${encodeURIComponent(category.id)}`}
              className={`stx-hover-chip inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold transition duration-200 ${activeCategoryId === category.id ? 'bg-[#0047AB] text-white shadow-[0_10px_24px_rgba(0,71,171,0.18)] hover:bg-[#191970] hover:text-white' : 'text-(--text-2)'}`}
            >
              <i className={`${normalizeIconClass(category.icon_class)} text-base`} aria-hidden />
              {category.name}
            </Link>
          ))}
          <button type="button" className="stx-hover-chip inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-(--text-2)">
            <Flame className="h-4 w-4" /> Ofertas
          </button>
        </div>
      </div>
    </header>
  )
}
