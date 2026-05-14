'use client'

import Link from 'next/link'
import { HeartOff, Sparkles } from 'lucide-react'
import ProductCard from '@/components/storefront/ProductCard'
import { useFavoritesStore } from '@/store/favoritesStore'

export default function FavoritesPage() {
	const favorites = useFavoritesStore((state) => state.items)
	const clearFavorites = useFavoritesStore((state) => state.clearFavorites)
	const sortedFavorites = [...favorites].sort((left, right) => right.favoritedAt - left.favoritedAt)

	return (
		<section className="mx-auto w-full max-w-7xl px-5 py-8">
			<div className="mb-8 flex flex-col gap-4 rounded-[28px] border border-white/70 bg-white/92 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur sm:p-8 lg:flex-row lg:items-end lg:justify-between">
				<div className="max-w-2xl space-y-3">
					<p className="inline-flex items-center gap-2 rounded-full bg-(--primary-light) px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-(--primary)">
						<Sparkles className="h-3.5 w-3.5" />
						Guardados
					</p>
					<h1 style={{ fontFamily: 'var(--font-display)' }} className="text-3xl font-black tracking-[-0.04em] text-[#111827] sm:text-4xl">
						Tus favoritos
					</h1>
					<p className="max-w-2xl text-sm leading-6 text-[#4a4a4a] sm:text-base">
						Los productos que marcas como favoritos se guardan en este navegador para que puedas volver a ellos cuando quieras.
					</p>
				</div>

				{sortedFavorites.length > 0 ? (
					<button
						type="button"
						onClick={clearFavorites}
						className="inline-flex h-11 items-center justify-center rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition duration-200 hover:border-[#0047ab] hover:text-[#0047ab]"
					>
						Limpiar favoritos
					</button>
				) : null}
			</div>

			{sortedFavorites.length > 0 ? (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
					{sortedFavorites.map((product) => (
						<ProductCard key={product.id} product={product} />
					))}
				</div>
			) : (
				<div className="rounded-[28px] border border-dashed border-[#d1d5db] bg-white p-10 text-center shadow-[0_24px_80px_rgba(15,23,42,0.04)]">
					<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-(--primary-light) text-(--primary)">
						<HeartOff className="h-7 w-7" />
					</div>
					<h2 className="mt-4 text-xl font-black tracking-[-0.03em] text-[#111827]">Aún no tienes favoritos</h2>
					<p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#4a4a4a]">
						Explora el catálogo y guarda los productos que más te gusten para revisarlos después.
					</p>
					<div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
						<Link href="/listing" className="inline-flex h-11 items-center justify-center rounded-2xl bg-(--primary) px-5 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark)">
							Ver productos
						</Link>
						<Link href="/profile" className="inline-flex h-11 items-center justify-center rounded-2xl border border-[#d3d3d3] bg-white px-5 text-sm font-semibold text-[#4a4a4a] transition duration-200 hover:border-[#0047ab] hover:text-[#0047ab]">
							Mi perfil
						</Link>
					</div>
				</div>
			)}
		</section>
	)
}