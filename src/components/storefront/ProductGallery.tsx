'use client'

import { useState, useRef, MouseEvent } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react'
import supabaseLoader from '@/lib/supabase/image-loader'

interface ProductGalleryProps {
  images: { id: string; image_url: string }[]
  discountBadge?: string | null
}

export default function ProductGallery({ images, discountBadge }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 })
  const [isZooming, setIsZooming] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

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

  const shareLinks = [
    { icon: 'ri-facebook-fill', href: '#', label: 'Facebook' },
    { icon: 'ri-instagram-line', href: '#', label: 'Instagram' },
    { icon: 'ri-whatsapp-line', href: '#', label: 'WhatsApp' },
    { icon: 'ri-links-line', href: '#', label: 'Copiar enlace' },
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
        <span className="text-xs font-bold text-[#8A8A8A]">Compartir:</span>
        <div className="flex gap-3">
          {shareLinks.map((link, i) => (
            <a 
              key={i} 
              href={link.href} 
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#4B5563] border border-(--border) hover:border-(--primary) hover:text-(--primary) transition-colors"
            >
              <i className={link.icon} />
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
