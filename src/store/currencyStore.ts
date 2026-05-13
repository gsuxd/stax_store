import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Currency = 'USD' | 'Bs'

interface CurrencyState {
  currency: Currency
  setCurrency: (currency: Currency) => void
}

export const useCurrencyStore = create<CurrencyState>()(
  persist(
    (set) => ({
      currency: 'USD',
      setCurrency: (currency) => set({ currency }),
    }),
    {
      name: 'stax-currency-preference',
    }
  )
)
