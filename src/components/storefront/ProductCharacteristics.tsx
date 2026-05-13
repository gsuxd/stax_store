import { Json } from '@/types/database.types'

interface ProductCharacteristicsProps {
  specifications: Json
}

export default function ProductCharacteristics({ specifications }: ProductCharacteristicsProps) {
  if (!specifications || typeof specifications !== 'object' || Array.isArray(specifications)) {
    return null
  }

  const specs = specifications as Record<string, string>

  return (
    <div className="mt-8 overflow-hidden rounded-3xl border border-(--border) bg-white">
      <div className="bg-[#F9FAFB] px-6 py-4 border-b border-(--border)">
        <h3 className="font-bold text-[#111827]">Características del producto</h3>
      </div>
      <div className="divide-y divide-(--border)">
        {Object.entries(specs).map(([key, value], i) => (
          <div key={key} className={`grid grid-cols-[1fr_2fr] px-6 py-3 text-sm ${i % 2 === 0 ? 'bg-[#F9FAFB]' : 'bg-white'}`}>
            <span className="text-[#6B7280]">{key}</span>
            <span className="font-bold text-[#111827]">{value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
