"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react"
import type { PromotionBanner } from "@/types/promotions"

type PromotionBannersClientProps = {
  banners: PromotionBanner[]
}

const AUTOPLAY_MS = 5000

function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "")
  if (normalized.length !== 6) return { r: 0, g: 71, b: 171 }

  const value = Number.parseInt(normalized, 16)
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  }
}

function rgbToHex(r: number, g: number, b: number) {
  return `#${[r, g, b]
    .map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, "0"))
    .join("")}`
}

function mixWithWhite(hex: string, amount: number) {
  const { r, g, b } = hexToRgb(hex)
  return rgbToHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount)
}

function mixWithBlack(hex: string, amount: number) {
  const { r, g, b } = hexToRgb(hex)
  return rgbToHex(r * (1 - amount), g * (1 - amount), b * (1 - amount))
}

function renderChipIcon(iconClass: string | null | undefined) {
  if (!iconClass) return <Sparkles size={14} />
  return <i aria-hidden="true" className={iconClass} />
}

async function getAverageColorFromImage(src: string) {
  return await new Promise<string>((resolve, reject) => {
    const image = new window.Image()
    image.crossOrigin = "anonymous"
    image.decoding = "async"

    image.onload = () => {
      try {
        const canvas = document.createElement("canvas")
        const context = canvas.getContext("2d", { willReadFrequently: true })

        if (!context) {
          reject(new Error("No se pudo crear el contexto del canvas"))
          return
        }

        const sampleWidth = 24
        const sampleHeight = 24
        canvas.width = sampleWidth
        canvas.height = sampleHeight
        context.drawImage(image, 0, 0, sampleWidth, sampleHeight)

        const { data } = context.getImageData(0, 0, sampleWidth, sampleHeight)
        let red = 0
        let green = 0
        let blue = 0

        for (let index = 0; index < data.length; index += 4) {
          red += data[index]
          green += data[index + 1]
          blue += data[index + 2]
        }

        const totalPixels = data.length / 4 || 1
        resolve(rgbToHex(red / totalPixels, green / totalPixels, blue / totalPixels))
      } catch {
        reject(new Error("No se pudo analizar el color de la imagen"))
      }
    }

    image.onerror = () => reject(new Error("No se pudo cargar la imagen del banner"))
    image.src = src
  })
}

export default function PromotionBannersClient({
  banners,
}: PromotionBannersClientProps) {
  const [index, setIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [heroBaseColor, setHeroBaseColor] = useState("#0047ab")

  const total = banners.length

  const safeIndex = useMemo(() => {
    if (total === 0) return 0
    return Math.max(0, Math.min(index, total - 1))
  }, [index, total])

  useEffect(() => {
    if (total <= 1 || isPaused) return

    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % total)
    }, AUTOPLAY_MS)

    return () => window.clearInterval(timer)
  }, [total, isPaused])

  useEffect(() => {
    const activeBanner = banners[safeIndex]
    if (!activeBanner?.image_url) return

    let cancelled = false

    void getAverageColorFromImage(activeBanner.image_url)
      .then((color) => {
        if (!cancelled) {
          setHeroBaseColor(color)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHeroBaseColor("#0047ab")
        }
      })

    return () => {
      cancelled = true
    }
  }, [banners, safeIndex])

  const next = () => setIndex((prev) => (prev + 1) % total)
  const prev = () => setIndex((prev) => (prev - 1 + total) % total)

  if (!total) return null

  return (
    <section
      className="relative w-full overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Promociones destacadas"
    >
      <div
        className="relative h-80 overflow-hidden sm:h-95 lg:h-115"
        style={{ backgroundColor: heroBaseColor }}
      >
        <div
          className="absolute inset-0 opacity-95"
          style={{
            backgroundImage: `linear-gradient(90deg, ${mixWithBlack(heroBaseColor, 0.18)} 0%, ${mixWithWhite(heroBaseColor, 0.08)} 18%, ${heroBaseColor} 48%, ${mixWithWhite(heroBaseColor, 0.08)} 82%, ${mixWithBlack(heroBaseColor, 0.18)} 100%)`,
          }}
        />

        <div className="absolute inset-0 bg-linear-to-r from-black/25 via-transparent to-black/25" />

        {banners.map((banner, i) => {
          const active = i === safeIndex
          const primaryText = banner.primary_button_text?.trim() || "Ver más"
          const secondaryText = banner.secondary_button_text?.trim() || ""

          return (
            <article
              key={banner.id}
              className={`absolute inset-0 transition-all duration-700 ease-out ${
                active
                  ? "translate-x-0 opacity-100"
                  : i < safeIndex
                    ? "-translate-x-6 opacity-0"
                    : "translate-x-6 opacity-0"
              }`}
              aria-hidden={!active}
            >
              <Image
                src={banner.image_url}
                alt={banner.title}
                fill
                priority={i === 0}
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 1120px"
                unoptimized
              />

              <div className="absolute inset-0 bg-linear-to-r from-[#0b132b]/85 via-[#0b132b]/50 to-[#0b132b]/10" />

              <div className="absolute inset-0 z-10 flex items-end p-6 sm:p-8 lg:p-12">
                <div className="max-w-xl">
                  {(banner.chip_text?.trim() || banner.chip_icon_class?.trim() || banner.discount_badge?.trim()) ? (
                    <span className="mb-3 mr-3 inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                      {renderChipIcon(banner.chip_icon_class)}
                      {banner.chip_text?.trim() || banner.discount_badge?.trim() || 'Nueva temporada'}
                    </span>
                  ) : null}
                  {banner.discount_badge && (
                    <span className="mb-3 inline-flex rounded-full border border-white/20 bg-[#f97316] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-[0_8px_24px_rgba(249,115,22,0.35)]">
                      {banner.discount_badge}
                    </span>
                  )}

                  <h2 className="text-2xl font-black tracking-[-0.03em] text-white sm:text-4xl lg:text-5xl">
                    {banner.title}
                  </h2>

                  {banner.subtitle && (
                    <p className="mt-3 max-w-lg text-sm leading-6 text-white/85 sm:text-base sm:leading-7">
                      {banner.subtitle}
                    </p>
                  )}

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      href={banner.link_url ?? "#"}
                      aria-disabled={!banner.link_url}
                      tabIndex={banner.link_url ? 0 : -1}
                      className={`inline-flex h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold transition ${
                        banner.link_url
                          ? "bg-white text-[#0f172a] hover:bg-[#e2e8f0]"
                          : "pointer-events-none bg-white/40 text-white/75"
                      }`}
                    >
                      {primaryText}
                    </Link>

                    {secondaryText ? (
                      <Link
                        href={banner.secondary_button_url ?? "#"}
                        aria-disabled={!banner.secondary_button_url}
                        tabIndex={banner.secondary_button_url ? 0 : -1}
                        className={`inline-flex h-11 items-center justify-center rounded-xl border px-5 text-sm font-semibold transition ${
                          banner.secondary_button_url
                            ? "border-white/70 bg-white/12 text-white hover:bg-white/20"
                            : "pointer-events-none border-white/40 bg-white/5 text-white/70"
                        }`}
                      >
                        {secondaryText}
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
            </article>
          )
        })}

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              className="absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white backdrop-blur transition hover:bg-white/30"
              aria-label="Banner anterior"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={next}
              className="absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white backdrop-blur transition hover:bg-white/30"
              aria-label="Banner siguiente"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          {banners.map((banner, dotIndex) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => setIndex(dotIndex)}
              className={`h-2.5 rounded-full transition-all ${
                dotIndex === safeIndex
                  ? "w-8 bg-[#0f172a]"
                  : "w-2.5 bg-slate-300 hover:bg-slate-400"
              }`}
              aria-label={`Ir al banner ${dotIndex + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
