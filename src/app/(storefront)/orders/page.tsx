import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createServiceClient, createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import OrdersClient from '@/components/storefront/OrdersClient'

export const metadata = {
  title: 'Mis Pedidos',
  description: 'Revisa el historial de tus pedidos y su estado.',
}

export default async function OrdersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?redirect=/orders')
  }

  const service = createServiceClient()
  const { data: sales, error } = await service
    .from('sale')
    .select(`
      id,
      created_at,
      final_total_usd,
      subtotal_usd,
      currency_paid,
      exchange_rate_snapshot,
      payment_reference,
      status,
      custom_discount_usd,
      promotion_discount_usd,
      promotion_id,
      sale_item(
        id,
        quantity,
        unit_price_usd,
        product(name, image_url),
        product_variant(name, sku, attributes)
      )
    `)
    .eq('customer_profile_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    logger.error('OrdersPage', 'Error al cargar pedidos', { error: error.message })
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-6">
      <div className="mb-4 flex items-center gap-2 text-xs text-[#8A8A8A]">
        <Link href="/" className="font-semibold text-[#0047AB]">Inicio</Link>
        <span>›</span>
        <span>Mis Pedidos</span>
      </div>

      <div className="mb-6">
        <h1 style={{ fontFamily: 'var(--font-display)' }} className="text-2xl font-black text-[#1C1C1C]">Mis Pedidos</h1>
        <p className="mt-1 text-sm text-[#8A8A8A]">Historial de tus compras realizadas en la tienda.</p>
      </div>

      <OrdersClient sales={(sales as any) ?? []} />
    </section>
  )
}
