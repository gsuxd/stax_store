'use client'

import Link from 'next/link'
import Image from 'next/image'
import React from 'react'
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
import useNavbarLogic from '@/hooks/useNavbarLogic'
import { useCartStore } from '@/store/cartStore'
import { useCurrencyStore } from '@/store/currencyStore'
import { useNavbarStore } from '@/store/navbarStore'
import useCurrencyDisplay from '@/hooks/useCurrencyDisplay'
import supabaseLoader from '@/lib/supabase/image-loader'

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
  const cartStore = useCartStore((state) => ({ items: state.items, lastAddedAt: state.lastAddedAt }))
  const isSideMenuOpen = useNavbarStore((state) => state.isSideMenuOpen)
  const closeSideMenu = useNavbarStore((state) => state.closeSideMenu)
  const toggleSideMenu = useNavbarStore((state) => state.toggleSideMenu)
  const currency = useCurrencyStore((s) => s.currency)
  const setCurrency = useCurrencyStore((s) => s.setCurrency)
  const { formatPrice } = useCurrencyDisplay()
  const {
    cartItems,
    cartItemsCount,
    cartPreviewItems,
    isCartPreviewOpen,
    openCartPreview,
    closeCartPreview,
    toggleCartPreview,
    openCurrency,
    setOpenCurrency,
    openProfile,
    setOpenProfile,
    isAuthenticated,
    user,
    cartPreviewMounted,
    countPulse,
    cartMenuRef,
  } = useNavbarLogic()
  const lastAddedAt = cartStore.lastAddedAt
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
    let isMounted = true

    supabase.auth.getUser().then(({ data }) => {
      if (isMounted) {
        setIsAuthenticated(Boolean(data.user))
        setUser(data.user ?? null)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(Boolean(session?.user))
      setUser(session?.user ?? null)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [supabase])

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (cartMenuRef.current && !cartMenuRef.current.contains(event.target as Node)) {
        closeCartPreview()
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeCartPreview()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [closeCartPreview])

  useEffect(() => {
    if (!lastAddedAt) return

    openCartPreview()

    if (cartPreviewTimerRef.current) {
      window.clearTimeout(cartPreviewTimerRef.current)
    }

    cartPreviewTimerRef.current = window.setTimeout(() => {
      closeCartPreview()
      cartPreviewTimerRef.current = null
    }, 3000)

    return () => {
      if (cartPreviewTimerRef.current) {
        window.clearTimeout(cartPreviewTimerRef.current)
        cartPreviewTimerRef.current = null
      }
    }
  }, [lastAddedAt, closeCartPreview, openCartPreview])

  useEffect(() => {
    if (isCartPreviewOpen) {
      window.requestAnimationFrame(() => {
        setCartPreviewMounted(true)
      })

      if (cartPreviewUnmountTimerRef.current) {
        window.clearTimeout(cartPreviewUnmountTimerRef.current)
        cartPreviewUnmountTimerRef.current = null
      }

      return
    }

    if (!cartPreviewMounted) return

    if (cartPreviewUnmountTimerRef.current) {
      window.clearTimeout(cartPreviewUnmountTimerRef.current)
    }

    cartPreviewUnmountTimerRef.current = window.setTimeout(() => {
      setCartPreviewMounted(false)
      cartPreviewUnmountTimerRef.current = null
    }, 180)
  }, [cartPreviewMounted, isCartPreviewOpen])

  useEffect(() => {
    if (!lastAddedAt) return

    window.requestAnimationFrame(() => {
      setCountPulse(true)
    })

    if (countPulseTimerRef.current) {
      window.clearTimeout(countPulseTimerRef.current)
    }

    countPulseTimerRef.current = window.setTimeout(() => {
      setCountPulse(false)
      countPulseTimerRef.current = null
    }, 300)

    return () => {
      if (countPulseTimerRef.current) {
        window.clearTimeout(countPulseTimerRef.current)
        countPulseTimerRef.current = null
      }
    }
  }, [lastAddedAt])

  // cartPreviewItems provided by `useNavbarLogic`

  return (
    <header className="sticky top-0 z-50 border-b border-(--border) bg-white shadow-(--shadow-sm)">
      <div className="mx-auto flex h-(--nav-h) w-full max-w-7xl items-center gap-4 px-5 sm:px-6">
        <button
          type="button"
          aria-label="Abrir menu"
          onClick={() => toggleSideMenu()}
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
                          {formatPrice(Number(product.price_usd))}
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
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] px-2 text-sm font-medium text-(--text-2) transition duration-200 hover:bg-(--primary-light) hover:text-(--primary)"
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
              <span className={`absolute right-0 top-0 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-(--primary) px-1 text-[10px] font-extrabold leading-none text-white ${countPulse ? 'animate-[cart-badge-pop_300ms_ease-out]' : ''}`}>
                {cartItemsCount}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => {
                toggleCartPreview()
                setOpenCurrency(false)
                setOpenProfile(false)
              }}
              className="relative hidden h-10 flex-col items-center justify-center gap-0.5 rounded-[10px] px-3 text-[11px] font-medium text-[#303030] transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary) md:inline-flex"
              aria-label="Carrito"
              aria-expanded={isCartPreviewOpen}
              aria-haspopup="dialog"
            >
              <ShoppingCart className="h-4.5 w-4.5" />
              <span>Carrito</span>
              <span className={`absolute right-0 top-0 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-(--primary) px-1 text-[10px] font-extrabold leading-none text-white ${countPulse ? 'animate-[cart-badge-pop_300ms_ease-out]' : ''}`}>
                {cartItemsCount}
              </span>
            </button>

            {cartPreviewMounted ? (
              <div
                className={`absolute right-0 top-full z-50 mt-2 w-[320px] origin-top overflow-hidden rounded-[18px] border border-(--border) bg-white shadow-[0_24px_60px_rgba(15,23,42,0.18)] transition-[opacity,transform] duration-200 ease-out ${isCartPreviewOpen ? 'pointer-events-auto translate-y-0 scale-100 opacity-100' : 'pointer-events-none -translate-y-1 scale-95 opacity-0'}`}
              >
                <div className="border-b border-[#EAEAEA] px-4 py-3">
                  <h2 className="text-sm font-bold text-[#1C1C1C]">Tu carrito</h2>
                </div>

                {cartItemsCount > 0 ? (
                  <div className="divide-y divide-[#EAEAEA]">
                    {cartPreviewItems.map((item) => (
                      <div key={item.cartLineId} className="flex items-center gap-3 px-4 py-3">
                        <div className="relative h-10 w-10 overflow-hidden rounded-xl bg-[#E8F4FB] text-[#0047AB]">
                          {item.image_url ? (
                            <Image
                              src={item.image_url}
                              alt={item.name}
                              fill
                              loader={supabaseLoader}
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <ShoppingBag className="h-4.5 w-4.5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#1C1C1C]">{item.name}</p>
                          <p className="truncate text-[11px] font-bold uppercase tracking-wide text-[#0047AB]">
                            {item.variantSku || item.sku}
                          </p>
                          <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#6B7280]">
                            <span>Cantidad: {item.cartQuantity}</span>
                            <span>{formatPrice(Number(item.price_usd) * item.cartQuantity)}</span>
                          </div>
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
                    onClick={() => closeCartPreview()}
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
              className="hidden md:inline-flex h-10 flex-col items-center justify-center gap-0.5 rounded-[10px] px-3 text-[11px] font-medium text-[#303030] transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary)"
              aria-label="Perfil"
            >
              <UserRound className="h-4.5 w-4.5" />
              <span>Perfil</span>
            </button>

            {openProfile ? (
              <div className="absolute right-0 mt-2 w-44 overflow-hidden rounded-[10px] border border-(--border) bg-white shadow-(--shadow-md)">
                {isAuthenticated ? (
                  <>
                    <Link href="/profile" onClick={() => setOpenProfile(false)} className="block w-full px-3 py-2 text-left text-xs font-semibold text-(--text-2) transition duration-200 hover:bg-(--red-light)/35 hover:text-(--primary)">
                      Mi perfil
                    </Link>
                    <Link href="/favorites" onClick={() => setOpenProfile(false)} className="block w-full px-3 py-2 text-left text-xs font-semibold text-(--text-2) transition duration-200 hover:bg-(--red-light)/35 hover:text-(--primary)">
                      Favoritos
                    </Link>
                    <button type="button" className="block w-full px-3 py-2 text-left text-xs font-semibold text-(--text-2) transition duration-200 hover:bg-(--red-light)/35 hover:text-(--primary)">
                      Mis compras
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/login" onClick={() => setOpenProfile(false)} className="block w-full px-3 py-2 text-left text-xs font-semibold text-(--text-2) transition duration-200 hover:bg-(--red-light)/35 hover:text-(--primary)">
                      Iniciar sesión
                    </Link>
                    <Link href="/register" onClick={() => setOpenProfile(false)} className="block w-full px-3 py-2 text-left text-xs font-semibold text-(--text-2) transition duration-200 hover:bg-(--red-light)/35 hover:text-(--primary)">
                      Registro
                    </Link>
                  </>
                )}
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
                        {formatPrice(Number(product.price_usd))}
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

      <div className="hidden md:block border-t border-(--border) bg-white">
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
          <Link
            href="/offers"
            className="stx-hover-chip inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-(--text-2) transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary)"
          >
            <Flame className="h-4 w-4" /> Ofertas
          </Link>
        </div>
      </div>
      {isSideMenuOpen ? (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => closeSideMenu()} />
          <aside className={`relative z-10 w-72.5 max-w-full bg-white shadow-lg transform transition-transform duration-200 ${isSideMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
            <div className="flex items-center justify-between border-b border-(--border) p-4">
                <div style={{ fontFamily: 'var(--font-display)' }} className="text-lg font-black">StaxShop</div>
              <button type="button" aria-label="Cerrar" onClick={() => closeSideMenu()} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-(--text-2)">
                ✕
              </button>
            </div>

              <div className="px-4 pt-3 pb-2">
                {isAuthenticated ? (
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-(--bg-soft) text-(--primary) font-bold">
                      {(() => {
                        const name = user?.user_metadata?.full_name || user?.email || ''
                        return name ? name.charAt(0).toUpperCase() : 'U'
                      })()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">Hola, {user?.user_metadata?.full_name || user?.email?.split('@')[0]}</p>
                      <Link href="/profile" onClick={() => closeSideMenu()} className="text-xs text-(--text-2) underline">Ver mi cuenta</Link>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">Hola, visitante</p>
                      <Link href="/login" onClick={() => closeSideMenu()} className="text-xs text-(--primary) font-semibold">Iniciar sesión →</Link>
                    </div>
                  </div>
                )}
              </div>

              <nav className="p-4">
              <div className="mb-4">
                <h3 className="mb-2 text-sm font-semibold">Categorías</h3>
                <ul className="flex flex-col gap-2">
                  {authorizedCategories.map((cat) => (
                    <li key={`drawer-cat-${cat.id}`}>
                      <Link href={`/listing?category=${encodeURIComponent(cat.id)}`} onClick={() => closeSideMenu()} className="block rounded-md px-3 py-2 text-sm text-(--text-2) hover:bg-(--bg-soft)">
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mb-4 border-t border-(--border) pt-4">
                <h3 className="mb-2 text-sm font-semibold">Mi cuenta</h3>
                {isAuthenticated ? (
                  <>
                    <Link href="/profile" onClick={() => closeSideMenu()} className="block px-3 py-2 text-sm text-(--text-2) hover:bg-(--bg-soft)">Mi perfil</Link>
                    <Link href="/favorites" onClick={() => closeSideMenu()} className="block px-3 py-2 text-sm text-(--text-2) hover:bg-(--bg-soft)">Favoritos</Link>
                    <Link href="/orders" onClick={() => closeSideMenu()} className="block px-3 py-2 text-sm text-(--text-2) hover:bg-(--bg-soft)">Mis compras</Link>
                  </>
                ) : (
                  <>
                    <Link href="/login" onClick={() => closeSideMenu()} className="block px-3 py-2 text-sm text-(--text-2) hover:bg-(--bg-soft)">Iniciar sesión</Link>
                    <Link href="/register" onClick={() => closeSideMenu()} className="block px-3 py-2 text-sm text-(--text-2) hover:bg-(--bg-soft)">Registro</Link>
                  </>
                )}
              </div>

              <div className="pt-2">
                <Link href="/cart" onClick={() => closeSideMenu()} className="inline-flex w-full items-center justify-center rounded-md bg-(--primary) px-4 py-2 text-sm font-semibold text-white">Ver carrito</Link>
              </div>
            </nav>
          </aside>
        </div>
      ) : null}
    </header>
  )
}
