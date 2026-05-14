import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Database } from '@/types/database.types'

type Product = Database['public']['Tables']['product']['Row']

export type FavoriteProduct = Product & {
	favoritedAt: number
}

interface FavoritesState {
	items: FavoriteProduct[]
	toggleFavorite: (product: Product) => void
	removeFavorite: (productId: string) => void
	clearFavorites: () => void
	isFavorite: (productId: string) => boolean
}

export const useFavoritesStore = create<FavoritesState>()(
	persist(
		(set, get) => ({
			items: [],

			toggleFavorite: (product) => {
				set((state) => {
					const exists = state.items.some((item) => item.id === product.id)

					if (exists) {
						return {
							items: state.items.filter((item) => item.id !== product.id),
						}
					}

					return {
						items: [
							{
								...product,
								favoritedAt: Date.now(),
							},
							...state.items,
						],
					}
				})
			},

			removeFavorite: (productId) => {
				set((state) => ({
					items: state.items.filter((item) => item.id !== productId),
				}))
			},

			clearFavorites: () => set({ items: [] }),

			isFavorite: (productId) => get().items.some((item) => item.id === productId),
		}),
		{
			name: 'tienda-favorites-storage',
			version: 1,
			migrate: (persistedState) => {
				const state = persistedState as Partial<FavoritesState> & { items?: FavoriteProduct[] }
				return {
					...state,
					items: (state.items ?? []).map((item) => ({
						...item,
						favoritedAt: item.favoritedAt ?? Date.now(),
					})),
				}
			},
		}
	)
)