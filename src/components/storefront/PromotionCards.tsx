import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { getPromotionCards } from "@/actions/promotions"

type PromotionCardType = "discount" | "brand" | "category"

type CardMeta = {
  label: string
  icon: ReactNode
  badgeClassName: string
}

const typeMeta: Record<PromotionCardType, CardMeta> = {
  discount: {
    label: "Descuento",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4">
        <path
          d="M6 18L18 6"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M8.5 9.5C9.32843 9.5 10 8.82843 10 8C10 7.17157 9.32843 6.5 8.5 6.5C7.67157 6.5 7 7.17157 7 8C7 8.82843 7.67157 9.5 8.5 9.5Z"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M15.5 17.5C16.3284 17.5 17 16.8284 17 16C17 15.1716 16.3284 14.5 15.5 14.5C14.6716 14.5 14 15.1716 14 16C14 16.8284 14.6716 17.5 15.5 17.5Z"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
    ),
    badgeClassName:
      "border-[#f97316]/20 bg-[#f97316] text-white shadow-[0_10px_26px_rgba(249,115,22,0.28)]",
  },
  brand: {
    label: "Marca",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4">
        <path
          d="M7 5.75C7 5.33579 7.33579 5 7.75 5H16.25C16.6642 5 17 5.33579 17 5.75V18.25C17 18.6642 16.6642 19 16.25 19H7.75C7.33579 19 7 18.6642 7 18.25V5.75Z"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="M8.75 8.5H15.25"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M8.75 11.5H13.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    ),
    badgeClassName: "border-white/20 bg-white/15 text-white backdrop-blur-sm",
  },
  category: {
    label: "Categoría",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4">
        <path d="M5 5H10V10H5V5Z" stroke="currentColor" strokeWidth="2" />
        <path d="M14 5H19V10H14V5Z" stroke="currentColor" strokeWidth="2" />
        <path d="M5 14H10V19H5V14Z" stroke="currentColor" strokeWidth="2" />
        <path d="M14 14H19V19H14V14Z" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
    badgeClassName: "border-white/20 bg-white/15 text-white backdrop-blur-sm",
  },
}

function getCardMeta(type: string): CardMeta {
  return typeMeta[type as PromotionCardType] ?? typeMeta.category
}

export default async function PromotionCards() {
  let cards = []

  try {
    cards = await getPromotionCards()
  } catch {
    return null
  }

  if (!cards.length) return null

  return (
    <section aria-label="Tarjetas promocionales" className="mx-auto w-full max-w-7xl px-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-2">
        {cards.map((card, idx) => {
          const meta = getCardMeta(card.type)
          const primaryHref = card.link_url ?? "#"
          const primaryText = card.primary_button_text?.trim() || "Explorar"

          // Layout: first card is a large hero on the left for lg+ screens.
          if (idx === 0) {
            return (
              <article
                key={card.id}
                className="stx-hover-lift group relative isolate overflow-hidden rounded-3xl border border-[#e6eef8] bg-white shadow-[0_18px_40px_rgba(7,21,43,0.12)] transition duration-300 lg:col-span-2 lg:row-span-2"
              >
                <div className="relative min-h-85 overflow-hidden sm:min-h-115">
                  <Image
                    src={card.image_url}
                    alt={card.title}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 66vw"
                    className="object-cover object-center transition duration-500 group-hover:scale-[1.05]"
                  />

                  <div className="absolute inset-0 bg-linear-to-t from-[#031426]/72 via-[#031426]/36 to-transparent" />

                  <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-5">
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${meta.badgeClassName}`}>
                      <span className="inline-flex text-current">{meta.icon}</span>
                      {meta.label}
                    </span>

                    {card.discount_badge ? (
                      <span className="inline-flex rounded-full border border-[#f97316]/25 bg-[#f97316] px-3 py-1 text-xs font-black uppercase tracking-[0.06em] text-white shadow-[0_12px_26px_rgba(249,115,22,0.28)]">
                        {card.discount_badge}
                      </span>
                    ) : null}
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                    <div className="max-w-md">
                      <h3 className="text-[clamp(1.8rem,2.6vw,2.6rem)] font-black leading-[0.95] tracking-[-0.045em] text-white drop-shadow-[0_8px_20px_rgba(0,0,0,0.28)]">
                        {card.title}
                      </h3>

                      {card.subtitle ? (
                        <p className="mt-2 text-sm leading-6 text-white/90 sm:text-[1rem]">
                          {card.subtitle}
                        </p>
                      ) : null}

                      <div className="mt-4">
                        <Link
                          href={primaryHref}
                          aria-disabled={!card.link_url}
                          tabIndex={card.link_url ? 0 : -1}
                          className={`inline-flex h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold transition duration-200 ${
                            card.link_url
                              ? "bg-white text-[#0f172a] shadow-[0_10px_22px_rgba(255,255,255,0.16)] hover:-translate-y-0.5 hover:bg-[#e2e8f0]"
                              : "pointer-events-none bg-white/70 text-[#0f172a]/70"
                          }`}
                        >
                          {primaryText}
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            )
          }

          // Small stacked cards on the right (idx 1,2)
          return (
            <article
              key={card.id}
              className="stx-hover-lift group relative isolate overflow-hidden rounded-3xl border border-[#e6eef8] transition duration-300 flex items-stretch bg-white shadow-sm"
            >
              {/* Background image with focal crop */}
              <div
                className="absolute inset-0 bg-cover bg-no-repeat"
                style={{ backgroundImage: `url(${card.image_url})`, backgroundPosition: 'center right', backgroundSize: 'cover' }}
              />
              {/* Dark overlay for stronger visual effect and contrast */}
              <div className="absolute inset-0 bg-linear-to-r from-[#021329]/75 via-[#031a35]/55 to-[#042042]/35 pointer-events-none" />

              <div className="relative z-10 flex w-full flex-col justify-center gap-4 p-5">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white shadow-sm backdrop-blur-sm">
                    {meta.icon}
                  </span>
                  <div>
                    <h4 className="font-extrabold text-white">{card.title}</h4>
                    {card.subtitle ? <p className="mt-1 text-sm text-white/85">{card.subtitle}</p> : null}
                  </div>
                </div>

                <div>
                  <Link
                    href={primaryHref}
                    aria-disabled={!card.link_url}
                    tabIndex={card.link_url ? 0 : -1}
                    className={`inline-flex h-9 items-center justify-center rounded-full px-4 text-sm font-semibold transition duration-200 ${
                      card.link_url
                        ? "bg-white text-[#003a87] shadow-sm hover:bg-[#e8eefc]"
                        : "pointer-events-none bg-white/30 text-white/70"
                    }`}
                  >
                    {primaryText}
                  </Link>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}