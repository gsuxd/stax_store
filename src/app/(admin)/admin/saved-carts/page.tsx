import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { logger } from '@/lib/logger'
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
  } catch (err) {
    logger.error('SavedCartsPage', 'Error al cargar carritos', { error: (err as Error).message })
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
  } catch (err) {
    logger.warn('SavedCartsPage', 'No se pudo cargar whatsapp_number', { error: (err as Error).message })
    // No es crítico, seguimos sin el número de WhatsApp.
  }

  return <SavedCartsClient carts={carts ?? []} whatsappNumber={whatsappNumber} />
}
