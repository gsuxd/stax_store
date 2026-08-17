'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

interface ProductDescriptionProps {
  description: string | null
}

export default function ProductDescription({ description }: ProductDescriptionProps) {
  const [isOpen, setIsOpen] = useState(false)

  if (!description || description.trim().length === 0) {
    return null
  }

  return (
    <div className="mt-4 overflow-hidden rounded-3xl border border-(--border) bg-white">
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        aria-expanded={isOpen}
        aria-controls="product-description-panel"
        className="flex w-full items-center justify-between bg-[#F9FAFB] px-6 py-4 text-left transition hover:bg-[#F3F4F6]"
      >
        <h3 className="font-bold text-[#111827]">Descripción del producto</h3>
        <ChevronDown
          className={`h-5 w-5 text-[#6B7280] transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      {isOpen ? (
        <div
          id="product-description-panel"
          className="border-t border-(--border) px-6 py-4 text-sm leading-relaxed whitespace-pre-line text-[#1F2937]"
        >
          {description}
        </div>
      ) : null}
    </div>
  )
}
