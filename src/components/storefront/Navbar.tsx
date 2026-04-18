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
    <header className="sticky top-0 z-50 border-b border-[#D3D3D3] bg-white shadow-[0_1px_4px_rgba(0,0,0,0.07)]">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-5">
        <button
          type="button"
          aria-label="Abrir menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#e5e7eb] text-[#4b5563] transition hover:bg-[#f8fafc] md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link href="/" style={{ fontFamily: 'var(--font-display)' }} className="shrink-0 text-2xl font-black leading-none tracking-[-0.02em] text-[#0047AB]">
          Stax<span className="text-[#1C1C1C]">Shop</span>
        </Link>

        <div className="relative hidden flex-1 md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9ca3af]" />
          <input
            type="search"
            placeholder="Buscar ropa, belleza, hogar..."
            className="h-11 w-full rounded-[30px] border-2 border-[#D3D3D3] bg-[#F4F4F4] pl-10 pr-4 text-sm text-[#1C1C1C] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white"
          />
          <button
            type="button"
            aria-label="Buscar"
            className="absolute right-[3px] top-1/2 inline-flex h-[38px] w-[38px] -translate-y-1/2 items-center justify-center rounded-full bg-[#0047AB] text-white transition hover:bg-[#191970]"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>

        <nav className="ml-auto flex items-center gap-2">
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setOpenCurrency((prev) => !prev)
                setOpenProfile(false)
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#D3D3D3] px-3 text-xs font-semibold text-[#4A4A4A] transition hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
            >
              {currency}
              <ChevronDown className="h-4 w-4" />
            </button>

            {openCurrency ? (
              <div className="absolute right-0 mt-2 w-24 overflow-hidden rounded-[10px] border border-[#D3D3D3] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
                <button
                  type="button"
                  onClick={() => {
                    setCurrency('USD')
                    setOpenCurrency(false)
                  }}
                  className="block w-full px-3 py-2 text-left text-xs font-semibold text-[#4A4A4A] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
                >
                  USD
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrency('Bs')
                    setOpenCurrency(false)
                  }}
                  className="block w-full px-3 py-2 text-left text-xs font-semibold text-[#4A4A4A] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
                >
                  Bs
                </button>
              </div>
            ) : null}
          </div>

          <div className="hidden h-8 w-px bg-[#D3D3D3] sm:block" />

          <Link
            href="/cart"
            className="relative inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-[#D3D3D3] px-3 text-[11px] font-semibold text-[#0047AB] transition hover:bg-[#87CEEB]/35"
            aria-label="Carrito"
          >
            <ShoppingCart className="h-4.5 w-4.5" />
            <span className="hidden md:inline">Carrito</span>
            <span className="absolute -right-1 -top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-[#0047AB] px-1 text-[10px] font-extrabold leading-none text-white">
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
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-[#D3D3D3] px-3 text-[11px] font-semibold text-[#4A4A4A] transition hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
              aria-label="Perfil"
            >
              <UserRound className="h-4.5 w-4.5" />
              <span className="hidden md:inline">Perfil</span>
            </button>

            {openProfile ? (
              <div className="absolute right-0 mt-2 w-44 overflow-hidden rounded-[10px] border border-[#D3D3D3] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
                <button type="button" className="block w-full px-3 py-2 text-left text-xs font-semibold text-[#4A4A4A] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]">
                  Mi perfil
                </button>
                <button type="button" className="block w-full px-3 py-2 text-left text-xs font-semibold text-[#4A4A4A] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]">
                  Favoritos
                </button>
                <button type="button" className="block w-full px-3 py-2 text-left text-xs font-semibold text-[#4A4A4A] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]">
                  Mis compras
                </button>
              </div>
            ) : null}
          </div>
        </nav>
      </div>

      <div className="border-t border-[#D3D3D3] bg-white">
        <div className="mx-auto flex h-11 w-full max-w-7xl items-center gap-0.5 overflow-x-auto px-5 text-sm">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-[#4A4A4A] transition hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
          >
            <Home className="h-4 w-4" /> Inicio
          </Link>
          <button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-[#4A4A4A] transition hover:bg-[#87CEEB]/35 hover:text-[#0047AB]">
            <ShoppingBag className="h-4 w-4" /> Ropa
          </button>
          <button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-[#4A4A4A] transition hover:bg-[#87CEEB]/35 hover:text-[#0047AB]">
            <Sparkles className="h-4 w-4" /> Belleza
          </button>
          <button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-[#4A4A4A] transition hover:bg-[#87CEEB]/35 hover:text-[#0047AB]">
            <House className="h-4 w-4" /> Hogar
          </button>
          <button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-[#4A4A4A] transition hover:bg-[#87CEEB]/35 hover:text-[#0047AB]">
            <Baby className="h-4 w-4" /> Bebes
          </button>
          <button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-[#4A4A4A] transition hover:bg-[#87CEEB]/35 hover:text-[#0047AB]">
            <Bike className="h-4 w-4" /> Deportes
          </button>
          <button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-[#4A4A4A] transition hover:bg-[#87CEEB]/35 hover:text-[#0047AB]">
            <Flower2 className="h-4 w-4" /> Bienestar
          </button>
          <button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-[#4A4A4A] transition hover:bg-[#87CEEB]/35 hover:text-[#0047AB]">
            <HeartPulse className="h-4 w-4" /> Mascotas
          </button>
          <button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-[#4A4A4A] transition hover:bg-[#87CEEB]/35 hover:text-[#0047AB]">
            <Gift className="h-4 w-4" /> Regalos
          </button>
          <button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-[13px] font-semibold text-[#0047AB] transition hover:bg-[#87CEEB]/35 hover:text-[#191970]">
            <Flame className="h-4 w-4" /> Ofertas
          </button>
        </div>
      </div>
    </header>
  )
}
