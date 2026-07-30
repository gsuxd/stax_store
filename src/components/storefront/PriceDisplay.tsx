'use client'

import useCurrencyDisplay from '@/hooks/useCurrencyDisplay'

export default function PriceDisplay({
  priceUsd,
  className,
  showIvaNote = true,
}: {
  priceUsd: number
  className?: string
  showIvaNote?: boolean
}) {
  const { formatPrice } = useCurrencyDisplay()

  return (
    <div className={className}>
      <p>{formatPrice(priceUsd)}</p>
      {showIvaNote && (
        <p className="text-[10px] text-[#8A8A8A] font-normal">No incluye IVA</p>
      )}
    </div>
  )
}
