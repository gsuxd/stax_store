import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { connection } from 'next/server'
import Image from 'next/image'
import Link from 'next/link'
import { createClient, isDemoMode } from '@/lib/supabase/server'
import { ShoppingCart, MessageCircle, ShoppingBag } from 'lucide-react'
import ShareCartClient from '@/components/storefront/ShareCartClient'
import type { SavedCartItem } from '@/actions/cart'

async function DynamicMarker() {
  await connection()
  return null
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params

  if (isDemoMode()) {
    return {
      title: 'Carrito compartido demo',
      description: 'Vista de demostración de un carrito compartido.',
    }
  }

  const supabase = await createClient()

  const { data } = await supabase
    .from('saved_cart')
    .select('customer_name, cart_data, total_usd')
    .eq('share_token', id)
    .maybeSingle()

  if (!data) {
    return { title: 'Carrito no encontrado', description: 'Este carrito ya no está disponible.' }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row = data as any
  const itemsMeta: SavedCartItem[] = Array.isArray(row.cart_data) ? row.cart_data : []
  const itemCount = itemsMeta.length
  const customerLabel = row.customer_name ? ` de ${row.customer_name}` : ''
  const title = `Carrito compartido${customerLabel} — ${itemCount} artículo${itemCount !== 1 ? 's' : ''}`
  const description = `${itemCount} producto${itemCount !== 1 ? 's' : ''} por un total de $${row.total_usd.toFixed(2)} USD.`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'Shop Stax',
    },
  }
}

export default async function ShareCartPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  if (isDemoMode()) {
    return (
      <Suspense fallback={null}>
        <DynamicMarker />
      </Suspense>
    )
  }

  const supabase = await createClient()

  // P1-23: select mínimo público + búsqueda por share_token (no por id).
  // La RLS nueva exige ser admin o dueño por email; el flujo público usa
  // share_token para abrir el link sin auth.
  const { data } = await supabase
    .from('saved_cart')
    .select('id, customer_name, cart_data, subtotal_usd, iva_usd, total_usd, created_at, status')
    .eq('share_token', id)
    .maybeSingle()

  if (!data) {
    notFound()
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cart = data as any
  const items: SavedCartItem[] = Array.isArray(cart.cart_data) ? cart.cart_data : []
  const itemCount = items.reduce((sum, i) => sum + (i.quantity || 0), 0)

  // Obtener número de WhatsApp
  const { data: gs } = await supabase
    .from('global_settings')
    .select('whatsapp_number')
    .eq('id', 1)
    .maybeSingle()
  const whatsappNumber = gs?.whatsapp_number ?? null

  const formatPrice = (value: number) =>
    new Intl.NumberFormat('es-VE', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)

  const shareUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/cart/share/${id}`

  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-8">
      {/* Breadcrumbs */}
      <nav className="mb-6 flex items-center gap-2 text-xs font-bold text-[#8A8A8A]">
        <Link href="/" className="transition-colors hover:text-[#0047AB]">Inicio</Link>
        <span>›</span>
        <span className="text-[#111827]">Carrito compartido</span>
      </nav>

      {/* Header */}
      <div className="mb-6 rounded-2xl border border-[#D3D3D3] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">
              Carrito compartido
            </p>
            <h1 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-2xl font-black tracking-[-0.04em] text-[#111827] sm:text-3xl">
              {cart.customer_name ? `Pedido de ${cart.customer_name}` : 'Pedido compartido'}
            </h1>
            <p className="mt-2 text-sm text-[#8A8A8A]">
              {itemCount} {itemCount === 1 ? 'artículo' : 'artículos'} · Compartido el {new Date(cart.created_at).toLocaleDateString('es-VE', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            <ShoppingCart className="h-3.5 w-3.5" />
            Pendiente
          </span>
        </div>

        {/* Share buttons */}
        <ShareCartClient shareUrl={shareUrl} title={`Carrito compartido${cart.customer_name ? ` de ${cart.customer_name}` : ''}`} whatsappNumber={whatsappNumber} cart={cart} />
      </div>

      {/* Items */}
      <div className="space-y-3">
        {items.map((item, idx) => (
          <article
            key={`${item.product_id}-${item.variant_id ?? idx}`}
            className="grid gap-4 rounded-2xl border border-[#D3D3D3] bg-white p-4 sm:grid-cols-[80px_1fr_auto]"
          >
            <div className="relative h-20 w-20 overflow-hidden rounded-xl bg-[#F4F4F4]">
              {item.image_url ? (
                <Image
                  src={item.image_url}
                  alt={item.name}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#9CA3AF]">
                  <ShoppingBag className="h-8 w-8" />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#0047AB]">
                {item.variant_sku || item.sku}
              </p>
              <h3 className="mt-1 text-sm font-semibold text-[#1C1C1C] truncate">
                {item.name}
              </h3>
              <p className="mt-1 text-sm font-black text-[#1C1C1C]">
                {formatPrice(Number(item.price_usd))}
              </p>
            </div>

            <div className="flex items-center justify-end">
              <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-xl bg-[#F4F4F4] px-3 text-sm font-bold text-[#1C1C1C]">
                x{item.quantity}
              </span>
            </div>
          </article>
        ))}
      </div>

      {/* Totals */}
      <div className="mt-6 rounded-2xl border border-[#D3D3D3] bg-white p-5">
        <h2 style={{ fontFamily: 'var(--font-display)' }} className="text-lg font-black text-[#1C1C1C]">
          Resumen del pedido
        </h2>
        <div className="mt-4 space-y-2 text-sm">
          <div className="flex items-center justify-between text-[#4A4A4A]">
            <span>Subtotal</span>
            <span className="font-semibold">{formatPrice(cart.subtotal_usd)}</span>
          </div>
          <div className="flex items-center justify-between text-[#4A4A4A]">
            <span>IVA (16%)</span>
            <span className="font-semibold">{formatPrice(cart.iva_usd)}</span>
          </div>
          <div className="mt-2 border-t border-[#E8E8E8] pt-2">
            <div className="flex items-center justify-between text-[#1C1C1C]">
              <span className="font-bold">Total</span>
              <span className="text-lg font-black">{formatPrice(cart.total_usd)}</span>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-5 space-y-2">
          {whatsappNumber ? (
            <Link
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`🛒 *Pedido #${cart.id.slice(0, 8)}*\n\nMe interesa este carrito compartido: ${shareUrl}\n\n*Productos:*\n${items.map(i => `• ${i.quantity}x ${i.name}`).join('\n')}\n\n*Total:* ${formatPrice(cart.total_usd)}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="stx-btn-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm"
            >
              <MessageCircle className="h-4 w-4" />
              Comprar este carrito por WhatsApp
            </Link>
          ) : null}
          <Link
            href="/"
            className="stx-btn-secondary flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            Ir a la tienda
          </Link>
        </div>
      </div>
    </section>
  )
}
