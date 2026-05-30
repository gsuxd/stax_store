import CartView from '@/components/storefront/CartView'
import { createServiceClient } from '@/lib/supabase/server'

export default async function CartPage() {
  const service = createServiceClient()
  const { data: gs } = await service
    .from('global_settings')
    .select('whatsapp_number')
    .eq('id', 1)
    .maybeSingle()

  return <CartView whatsappNumber={gs?.whatsapp_number ?? null} />
}
