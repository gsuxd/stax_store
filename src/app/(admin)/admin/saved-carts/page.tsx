import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import SavedCartsClient from '@/components/admin/SavedCartsClient'

export default async function SavedCartsPage() {
  const supabase = await createClient()

  // Solo carritos pendientes — los convertidos a venta se eliminan automáticamente
  let carts = null
  try {
    const result = await supabase
      .from('saved_cart')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(100)
    if (result.error) throw result.error
    carts = result.data
  } catch {
    // Sesión expirada o rota — redirigimos a login para obtener tokens frescos.
    redirect('/login')
  }

  // Leer el número de WhatsApp de global_settings
  let whatsappNumber: string | null = null
  try {
    const { data: gs } = await supabase
      .from('global_settings')
      .select('whatsapp_number')
      .eq('id', 1)
      .maybeSingle()
    whatsappNumber = gs?.whatsapp_number ?? null
  } catch {
    // No es crítico, seguimos sin el número de WhatsApp.
  }

  return <SavedCartsClient carts={carts ?? []} whatsappNumber={whatsappNumber} />
}
