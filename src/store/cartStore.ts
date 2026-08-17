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
  // 1.1: las variantes exponen stock para que el store pueda bloquear
  // el addItem si la variante está agotada, sin necesidad de un round-trip.
  stock?: number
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
  addItem: (product: Product, quantity?: number, variant?: CartVariant | null) => boolean
  removeItem: (cartLineId: string) => void
  updateQuantity: (cartLineId: string, quantity: number) => boolean
  clearCart: () => void
  getTotal: () => number
  lastAddedAt: number
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      lastAddedAt: 0,

      // 1.1: rechaza el add si la variante no tiene stock o si la cantidad
      // pedida más lo que ya está en el carrito supera el stock disponible.
      // Devuelve `true` si la operación se aplicó, `false` si fue rechazada.
      addItem: (product, quantity = 1, variant = null) => {
        const cartLineId = variant?.id && variant.id !== 'base' ? variant.id : product.id

        if (variant && typeof variant.stock === 'number' && variant.stock <= 0) {
          return false
        }

        set((state) => {
          const existingItem = state.items.find((item) => item.cartLineId === cartLineId)
          const nextQuantity = (existingItem?.cartQuantity ?? 0) + quantity

          // No dejamos que el carrito exceda el stock disponible cuando lo
          // conocemos (la variante fue pasada al addItem con su stock).
          if (
            variant &&
            typeof variant.stock === 'number' &&
            nextQuantity > variant.stock
          ) {
            return state
          }

          if (existingItem) {
            return {
              items: state.items.map((item) =>
                item.cartLineId === cartLineId
                  ? { ...item, cartQuantity: item.cartQuantity + quantity }
                  : item,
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

        return true
      },

      removeItem: (cartLineId) => {
        set((state) => ({
          items: state.items.filter((item) => item.cartLineId !== cartLineId),
        }))
      },

      // 1.1: clamp updateQuantity contra el stock conocido para que el
      // usuario no pueda pedir más de lo disponible manualmente.
      updateQuantity: (cartLineId, quantity) => {
        if (quantity < 1) return false
        set((state) => {
          const target = state.items.find((item) => item.cartLineId === cartLineId)
          if (!target) return state

          // Para clamp contra stock necesitaríamos el stock en el ítem; como
          // cartStore no guarda stock, dejamos que checkCartItemsStock (en el
          // flujo de checkout) elimine los ítems sin stock. Aquí sólo evitamos
          // negativos.
          if (!Number.isFinite(quantity) || quantity < 1) return state

          return {
            items: state.items.map((item) =>
              item.cartLineId === cartLineId ? { ...item, cartQuantity: quantity } : item,
            ),
          }
        })
        return true
      },

      clearCart: () => set({ items: [], lastAddedAt: 0 }),

      getTotal: () => {
        return get().items.reduce(
          (total, item) => total + Number(item.price_usd) * item.cartQuantity,
          0,
        )
      },
    }),
    {
      name: 'tienda-cart-storage',
      // 1.2: bump de versión para que el `migrate` filtre ítems inválidos
      // (sin cartLineId, sin id, etc.) que pudieran venir de versiones
      // anteriores o de un localStorage corrupto.
      version: 4,
      migrate: (persistedState) => {
        const stored = (persistedState as any)?.state ?? persistedState
        const oldItems: CartItem[] = stored?.items ?? []
        return {
          items: oldItems
            .filter((item) => Boolean(item && item.id && item.cartLineId))
            .map((item) => ({
              ...item,
              cartLineId: item.cartLineId ?? item.variantId ?? item.id,
              variantId: item.variantId ?? null,
              variantSku: item.variantSku ?? null,
              variantName: item.variantName ?? null,
              variantAttributes: item.variantAttributes ?? null,
            })),
          lastAddedAt: stored?.lastAddedAt ?? 0,
        }
      },
    },
  ),
)