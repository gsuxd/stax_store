'use client'

import { useEffect, useState, useRef, MouseEvent } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react'
import { RiFacebookLine, RiInstagramLine, RiWhatsappLine, RiExternalLinkLine, RiCheckLine } from 'react-icons/ri'
import supabaseLoader from '@/lib/supabase/image-loader'

interface ProductGalleryProps {
  images: { id: string; image_url: string }[]
  discountBadge?: string | null
  shareTitle?: string
}

export default function ProductGallery({ images, discountBadge, shareTitle }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 })
  const [isZooming, setIsZooming] = useState(false)
  const [copyFeedback, setCopyFeedback] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const copyTimerRef = useRef<number | null>(null)

  const currentImage = images[activeIndex]?.image_url || '/placeholder.svg'

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return
    const { left, top, width, height } = containerRef.current.getBoundingClientRect()
    const x = ((e.pageX - left) / width) * 100
    const y = ((e.pageY - top) / height) * 100
    setZoomPosition({ x, y })
  }

  const handleNext = () => setActiveIndex((prev) => (prev + 1) % images.length)
  const handlePrev = () => setActiveIndex((prev) => (prev - 1 + images.length) % images.length)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const handleShare = async (target: 'facebook' | 'instagram' | 'whatsapp' | 'copy') => {
    const url = window.location.href
    const title = shareTitle || document.title
    const shareText = `${title} - Stax Store`

    if (target === 'copy') {
      await navigator.clipboard.writeText(url)
      setCopyFeedback(true)

      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }

      copyTimerRef.current = window.setTimeout(() => {
        setCopyFeedback(false)
        copyTimerRef.current = null
      }, 2000)
      return
    }

    if (target === 'facebook') {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer')
      return
    }

    if (target === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`, '_blank', 'noopener,noreferrer')
      return
    }

    if (navigator.share) {
      await navigator.share({ title, text: shareText, url })
      return
    }

    await navigator.clipboard.writeText(url)
    setCopyFeedback(true)
  }

  const shareButtons = [
    { icon: RiFacebookLine, label: 'Facebook', target: 'facebook' as const },
    { icon: RiInstagramLine, label: 'Instagram', target: 'instagram' as const },
    { icon: RiWhatsappLine, label: 'WhatsApp', target: 'whatsapp' as const },
    { icon: copyFeedback ? RiCheckLine : RiExternalLinkLine, label: copyFeedback ? 'Enlace copiado' : 'Copiar enlace', target: 'copy' as const },
  ]

  return (
    <div className="mx-auto flex w-full max-w-[clamp(398px,41.5vw,598px)] flex-col gap-4">
      {/* Main Image Container */}
      <div 
        className="relative aspect-square w-full overflow-hidden rounded-3xl border border-(--border) bg-white group cursor-zoom-in"
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsZooming(true)}
        onMouseLeave={() => setIsZooming(false)}
      >
        {/* Discount Badge */}
        {discountBadge && (
          <div className="absolute left-4 top-4 z-10 rounded-full bg-(--primary) px-3 py-1 text-xs font-bold text-white shadow-sm">
            {discountBadge}
          </div>
        )}

        {/* Image / Zoom */}
        <div 
          className="relative h-full w-full transition-transform duration-200"
          style={isZooming ? {
            transform: 'scale(1.5)',
            transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%`
          } : {}}
        >
          <Image
            src={currentImage}
            alt="Product image"
            fill
            className="object-contain p-8"
            priority
            loader={supabaseLoader}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 45vw"
          />
        </div>

        {/* Zoom Indicator */}
        {!isZooming && (
          <div className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-bold text-[#4B5563] backdrop-blur-sm transition-opacity group-hover:opacity-100 lg:opacity-0">
            <Maximize2 className="h-3 w-3" />
            Click para zoom
          </div>
        )}

        {/* Navigation Arrows */}
        {images.length > 1 && (
          <>
            <button 
              onClick={(e) => { e.stopPropagation(); handlePrev(); }}
              className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#111827] opacity-0 shadow-md transition-opacity hover:bg-white group-hover:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); handleNext(); }}
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#111827] opacity-0 shadow-md transition-opacity hover:bg-white group-hover:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnails */}
      <div className="grid grid-cols-5 gap-3">
        {images.map((img, idx) => (
          <button
            key={img.id}
            onClick={() => setActiveIndex(idx)}
            className={
              "relative aspect-square overflow-hidden rounded-2xl border-2 transition-all" + (activeIndex === idx 
                ? " border-(--primary) bg-(--primary-light)" 
                : " border-transparent bg-white hover:border-(--border)"
              )
            }
          >
            <Image
              src={img.image_url}
              alt={`Thumbnail ${idx + 1}`}
              fill
              loader={supabaseLoader}
              sizes="80px"
              className="object-contain p-2"
            />
          </button>
        ))}
      </div>

      {/* Social Share */}
      <div className="mt-2 flex items-center gap-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8A8A8A]"><RiExternalLinkLine className="h-3.5 w-3.5" />Compartir:</span>
        <div className="flex gap-3">
          {shareButtons.map((button) => {
            const Icon = button.icon

            return (
              <button
                key={button.label}
                type="button"
                onClick={() => handleShare(button.target)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-(--border) bg-white text-[#4B5563] transition-colors hover:border-(--primary) hover:text-(--primary)"
                aria-label={button.label}
              >
                <Icon className="h-4 w-4" />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
