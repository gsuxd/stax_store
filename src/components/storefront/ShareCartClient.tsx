'use client'

import { useState } from 'react'
import { Share2, Copy, Check, MessageCircle } from 'lucide-react'
import { RiFacebookLine, RiWhatsappLine } from 'react-icons/ri'

type ShareCartClientProps = {
  shareUrl: string
  title: string
  whatsappNumber: string | null
  cart: {
    id: string
    customer_name: string | null
    total_usd: number
  }
}

export default function ShareCartClient({ shareUrl, title, whatsappNumber, cart }: ShareCartClientProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
    } catch {
      // fallback
      const ta = document.createElement('textarea')
      ta.value = shareUrl
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleFacebookShare = () => {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'noopener,noreferrer'
    )
  }

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(`${title}\n\nMira este carrito: ${shareUrl}\n\nTotal: $${cart.total_usd.toFixed(2)} USD`)
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer')
  }

  const handleNativeShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title,
        text: `Mira este carrito compartido — Total: $${cart.total_usd.toFixed(2)} USD`,
        url: shareUrl,
      })
    } else {
      handleCopy()
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="text-xs font-bold text-[#8A8A8A] flex items-center gap-1.5">
        <Share2 className="h-3.5 w-3.5" />
        Compartir:
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white text-[#4A4A4A] transition hover:border-[#0047AB] hover:text-[#0047AB]"
          title={copied ? '¡Copiado!' : 'Copiar enlace'}
        >
          {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={handleFacebookShare}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white text-[#1877F2] transition hover:bg-[#1877F2]/10 hover:border-[#1877F2]"
          title="Compartir en Facebook"
        >
          <RiFacebookLine className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleWhatsAppShare}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white text-[#25D366] transition hover:bg-[#25D366]/10 hover:border-[#25D366]"
          title="Compartir por WhatsApp"
        >
          <RiWhatsappLine className="h-4 w-4" />
        </button>

        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#D3D3D3] bg-white px-3 text-xs font-semibold text-[#4A4A4A] transition hover:border-[#0047AB] hover:text-[#0047AB]"
            title="Compartir"
          >
            <Share2 className="h-3.5 w-3.5" />
            Más
          </button>
        )}
      </div>
    </div>
  )
}
