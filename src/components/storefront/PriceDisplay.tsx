'use client'

import useCurrencyDisplay from '@/hooks/useCurrencyDisplay'

export default function PriceDisplay({
  priceUsd,
  className,
}: {
  priceUsd: number
  className?: string
}) {
  const { formatPrice } = useCurrencyDisplay()

  return <p className={className}>{formatPrice(priceUsd)}</p>
}
