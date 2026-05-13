'use client'

import { useCallback } from 'react'
import { useCurrencyStore } from '@/store/currencyStore'
import useExchangeRate from '@/hooks/useExchangeRate'

export default function useCurrencyDisplay() {
  const currency = useCurrencyStore((s) => s.currency)
  const { rate } = useExchangeRate()

  const formatPrice = useCallback(
    (amount: number) => {
      if (currency === 'Bs' && rate !== null) {
        return new Intl.NumberFormat('es-VE', {
          style: 'currency',
          currency: 'VES',
          maximumFractionDigits: 2,
        })
          .format(amount * rate)
          .replace('.S', '.')
      }

      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2,
      }).format(amount)
    },
    [currency, rate]
  )

  return { currency, rate, formatPrice }
}
