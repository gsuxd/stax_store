import { useMemo } from 'react'
import { calculateDiscount } from '@/lib/utils/formatters'

export type CartItemData = {
  price_usd: number
  price_adjustment?: number
  quantity: number
}

interface UseCartCalculationsProps {
  items: CartItemData[]
  promotionDiscount?: number
  customDiscount?: number
  exchangeRate?: number
}

export function useCartCalculations({
  items,
  promotionDiscount = 0,
  customDiscount = 0,
  exchangeRate = 1,
}: UseCartCalculationsProps) {
  return useMemo(() => {
    const subtotalUsd = items.reduce((sum, item) => {
      const unitPrice = item.price_usd + (item.price_adjustment || 0)
      return sum + unitPrice * (item.quantity || 0)
    }, 0)

    const totalDiscountsUsd = (promotionDiscount || 0) + (customDiscount || 0)
    const finalTotalUsd = calculateDiscount(subtotalUsd, totalDiscountsUsd)
    const finalTotalVef = finalTotalUsd * (exchangeRate || 1)

    return {
      subtotalUsd,
      totalDiscountsUsd,
      finalTotalUsd,
      finalTotalVef,
    }
  }, [items, promotionDiscount, customDiscount, exchangeRate])
}
