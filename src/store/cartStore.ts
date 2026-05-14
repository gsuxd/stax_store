import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Database } from '@/types/database.types'

// Extract the Product type from the Database types
type Product = Database['public']['Tables']['product']['Row']

type CartVariant = {
  id: string
  sku?: string | null
  name?: string | null
  attributes?: Record<string, string> | null
}

export interface CartItem extends Product {
  cartLineId: string
  cartQuantity: number
  variantId?: string | null
  variantSku?: string | null
  variantName?: string | null
  variantAttributes?: Record<string, string> | null
}

interface CartState {
  items: CartItem[]
  addItem: (product: Product, quantity?: number, variant?: CartVariant | null) => void
  removeItem: (cartLineId: string) => void
  updateQuantity: (cartLineId: string, quantity: number) => void
  clearCart: () => void
  getTotal: () => number
  lastAddedAt: number
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      lastAddedAt: 0,

      addItem: (product, quantity = 1, variant = null) => {
        const cartLineId = variant?.id && variant.id !== 'base' ? variant.id : product.id

        set((state) => {
          const existingItem = state.items.find((item) => item.cartLineId === cartLineId)
          
          if (existingItem) {
            return {
              items: state.items.map((item) =>
                item.cartLineId === cartLineId
                  ? { ...item, cartQuantity: item.cartQuantity + quantity }
                  : item
              ),
            }
          }
          
          return {
            items: [
              ...state.items,
              {
                ...product,
                cartLineId,
                cartQuantity: quantity,
                variantId: variant?.id ?? null,
                variantSku: variant?.sku ?? null,
                variantName: variant?.name ?? null,
                variantAttributes: variant?.attributes ?? null,
              },
            ],
            lastAddedAt: Date.now(),
          }
        })
      },

      removeItem: (cartLineId) => {
        set((state) => ({
          items: state.items.filter((item) => item.cartLineId !== cartLineId),
        }))
      },

      updateQuantity: (cartLineId, quantity) => {
        set((state) => ({
          items: state.items.map((item) =>
            item.cartLineId === cartLineId ? { ...item, cartQuantity: quantity } : item
          ),
        }))
      },

      clearCart: () => set({ items: [], lastAddedAt: 0 }),

      getTotal: () => {
        return get().items.reduce(
          (total, item) => total + Number(item.price_usd) * item.cartQuantity,
          0
        )
      },
    }),
    {
      name: 'tienda-cart-storage', // Key saved in the browser's storage
      version: 3,
      migrate: (persistedState) => {
        const state = persistedState as Partial<CartState> & { items?: CartItem[] }
        return {
          ...state,
          items: (state.items ?? []).map((item) => ({
            ...item,
            cartLineId: item.cartLineId ?? item.variantId ?? item.id,
            variantId: item.variantId ?? null,
            variantSku: item.variantSku ?? null,
            variantName: item.variantName ?? null,
            variantAttributes: item.variantAttributes ?? null,
          })),
          lastAddedAt: state.lastAddedAt ?? 0,
        }
      },
    }
  )
)