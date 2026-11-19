import { Star } from 'lucide-react'

const MOCK_REVIEWS = [
  {
    id: 1,
    author: 'María G.',
    rating: 5,
    date: 'hace 2 días',
    content: 'El vestido es precioso, la tela es de muy buena calidad y el corte queda perfecto. Lo recomiendo al 100%.',
    avatar: 'MG'
  },
  {
    id: 2,
    author: 'Laura R.',
    rating: 4,
    date: 'hace 5 días',
    content: 'Muy lindo, llegó rápido. El color es exactamente igual a las fotos. Pedí mi talla habitual y quedó perfecto.',
    avatar: 'LR'
  },
  {
    id: 3,
    author: 'Andrea P.',
    rating: 5,
    date: 'hace 1 semana',
    content: '¡Hermoso! Ya es el tercer artículo que compro de esta marca y siempre quedo satisfecha con la calidad.',
    avatar: 'AP'
  }
]

type ProductReview = {
  id: number
  author: string
  rating: number
  date: string
  content: string
  avatar: string
}

export default function ProductReviews({ reviews = MOCK_REVIEWS }: { reviews?: ProductReview[] }) {
  return (
    <div className="mt-8 rounded-3xl border border-(--border) bg-white p-6">
      <div className="mb-6 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-black text-[#111827]">
          <Star className="h-5 w-5 fill-[#111827]" />
          Reseñas de clientes
        </h3>
        <button className="text-sm font-bold text-(--primary) hover:underline">
          Ver todas ›
        </button>
      </div>

      <div className="space-y-6">
        {reviews.map((review) => (
          <div key={review.id} className="border-b border-(--border) last:border-0 pb-6 last:pb-0">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F4F6] text-xs font-bold text-[#6B7280]">
                {review.avatar}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#111827]">{review.author}</span>
                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star 
                        key={i} 
                        className={`h-3 w-3 ${i < review.rating ? 'fill-[#F5A623] text-[#F5A623]' : 'text-[#D1D5DB]'}`} 
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-[#8A8A8A]">· {review.date}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
                  {review.content}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
