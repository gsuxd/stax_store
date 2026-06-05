import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import SavedCartsClient from '@/components/admin/SavedCartsClient'

export default async function SavedCartsPage() {
  let supabase
  try {
    supabase = await createClient()
  } catch {
    // La sesión es inválida — redirigimos a login para que el usuario
    // vuelva a autenticarse y obtenga tokens frescos.
    redirect('/login')
  }

  // Solo carritos pendientes — los convertidos a venta se eliminan automáticamente
  const { data: carts, error } = await supabase!
    .from('saved_cart')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) throw new Error(error.message)

  // Leer el número de WhatsApp de global_settings
  const { data: gs } = await supabase!
    .from('global_settings')
    .select('whatsapp_number')
    .eq('id', 1)
    .maybeSingle()

  return <SavedCartsClient carts={carts ?? []} whatsappNumber={gs?.whatsapp_number ?? null} />
}
