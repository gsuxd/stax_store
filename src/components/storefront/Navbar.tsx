'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  Bike,
  ChevronDown,
  Flame,
  Gift,
  HeartPulse,
  Home,
  Menu,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  UserRound,
  Flower2,
  House,
  Baby,
} from 'lucide-react'
import { useCartStore } from '@/store/cartStore'

export default function Navbar() {
  const cartItemsCount = useCartStore((state) => state.items.length)
  const [currency, setCurrency] = useState<'USD' | 'Bs'>('USD')
  const [openCurrency, setOpenCurrency] = useState(false)
  const [openProfile, setOpenProfile] = useState(false)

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

        <div className="relative hidden max-w-145 flex-1 md:block">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-(--text-3)" />
          <input
            type="search"
            placeholder="Buscar ropa, belleza, hogar…"
            className="h-11 w-full rounded-[30px] border-2 border-(--border) bg-(--bg) pl-10 pr-12 text-sm text-(--text) outline-none transition placeholder:text-(--text-3) focus:border-(--primary) focus:bg-white"
          />
          <button
            type="button"
            aria-label="Buscar"
            className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-(--primary) text-white transition hover:bg-(--primary-dark)"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>

        <nav className="ml-auto flex items-center gap-2 sm:gap-4">
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setOpenCurrency((prev) => !prev)
                setOpenProfile(false)
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] px-2 text-sm font-medium text-(--text-2) transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary)"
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
                  className="block w-full px-3 py-2 text-left text-xs font-semibold text-(--text-2) transition duration-200 hover:bg-(--red-light)/35 hover:text-(--primary)"
                >
                  USD
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrency('Bs')
                    setOpenCurrency(false)
                  }}
                  className="block w-full px-3 py-2 text-left text-xs font-semibold text-(--text-2) transition duration-200 hover:bg-(--red-light)/35 hover:text-(--primary)"
                >
                  Bs
                </button>
              </div>
            ) : null}
          </div>

          <div className="hidden h-8 w-px bg-(--border) sm:block" />

          <Link
            href="/cart"
            className="relative inline-flex h-10 flex-col items-center justify-center gap-0.5 rounded-[10px] px-3 text-[11px] font-medium text-[#303030] transition duration-200 hover:bg-(--bg-soft) hover:text-(--primary)"
            aria-label="Carrito"
          >
            <ShoppingCart className="h-4.5 w-4.5" />
            <span>Carrito</span>
            <span className="absolute right-0 top-0 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-(--primary) px-1 text-[10px] font-extrabold leading-none text-white">
              {cartItemsCount}
            </span>
          </Link>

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

      <div className="border-t border-(--border) bg-white">
        <div className="mx-auto flex h-(--nav-sub-h) w-full max-w-7xl items-center gap-1 overflow-x-auto px-5 text-sm sm:px-6">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-(--primary) px-3.5 py-1.5 text-[13px] font-semibold text-white transition duration-200 hover:bg-(--primary-dark) hover:shadow-[0_10px_24px_rgba(0,71,171,0.18)]"
          >
            <Home className="h-4 w-4" /> Inicio
          </Link>
          <button type="button" className="stx-hover-chip inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-(--text-2)">
            <ShoppingBag className="h-4 w-4" /> Ropa
          </button>
          <button type="button" className="stx-hover-chip inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-(--text-2)">
            <Sparkles className="h-4 w-4" /> Belleza
          </button>
          <button type="button" className="stx-hover-chip inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-(--text-2)">
            <House className="h-4 w-4" /> Hogar
          </button>
          <button type="button" className="stx-hover-chip inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-(--text-2)">
            <Baby className="h-4 w-4" /> Bebes
          </button>
          <button type="button" className="stx-hover-chip inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-(--text-2)">
            <Bike className="h-4 w-4" /> Deportes
          </button>
          <button type="button" className="stx-hover-chip inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-(--text-2)">
            <HeartPulse className="h-4 w-4" /> Mascotas
          </button>
          <button type="button" className="stx-hover-chip inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-(--text-2)">
            <Flower2 className="h-4 w-4" /> Bienestar
          </button>
          <button type="button" className="stx-hover-chip inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-(--text-2)">
            <Gift className="h-4 w-4" /> Regalos
          </button>
          <button type="button" className="stx-hover-chip inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-(--text-2)">
            <Flame className="h-4 w-4" /> Ofertas
          </button>
        </div>
      </div>
    </header>
  )
}
