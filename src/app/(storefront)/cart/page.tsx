import type { Metadata } from 'next'
import CartView from '@/components/storefront/CartView'
import { createServiceClient } from '@/lib/supabase/server'

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Mi Carrito',
    description: 'Revisa los productos en tu carrito de compras y finaliza tu pedido por WhatsApp.',
    openGraph: {
      title: 'Mi Carrito — Shop Stax',
      description: 'Revisa los productos en tu carrito de compras y finaliza tu pedido por WhatsApp.',
      type: 'website',
    },
  }
}

export default async function CartPage() {
  const service = createServiceClient()
  const { data: gs } = await service
    .from('global_settings')
    .select('whatsapp_number')
    .eq('id', 1)
    .maybeSingle()

  return <CartView whatsappNumber={gs?.whatsapp_number ?? null} />
}
