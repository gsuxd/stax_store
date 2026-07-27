import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { logger } from '@/lib/logger'
import SavedCartsClient from '@/components/admin/SavedCartsClient'
import type { Database } from '@/types/database.types'

type SavedCartRow = Database['public']['Tables']['saved_cart']['Row']

export default async function SavedCartsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string; perPage?: string }>
}) {
  const { q, status, page = '1', perPage = '20' } = await searchParams
  const pageNum = parseInt(page || '1', 10) || 1
  const perPageNum = parseInt(perPage || '20', 10) || 20
  const supabase = await createClient()

  let query = supabase
    .from('saved_cart')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })

  if (status && ['pending', 'attended', 'completed', 'cancelled'].includes(status)) {
    query = query.eq('status', status)
  } else {
    query = query.eq('status', 'pending')
  }

  if (q) {
    const escapedQ = q.replace(/[\\%_]/g, '\\$&')
    query = query.or(`customer_name.ilike.%${escapedQ}%,customer_phone.ilike.%${escapedQ}%,customer_email.ilike.%${escapedQ}%`)
  }

  const start = (pageNum - 1) * perPageNum
  const end = start + perPageNum - 1

  let carts: SavedCartRow[] = []
  let totalCount = 0
  try {
    const result = await query.range(start, end)
    if (result.error) throw result.error
    carts = (result.data ?? []) as SavedCartRow[]
    totalCount = result.count ?? 0
  } catch (err) {
    logger.error('SavedCartsPage', 'Error al cargar carritos', { error: (err as Error).message })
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
  }

  return <SavedCartsClient carts={carts} whatsappNumber={whatsappNumber} totalCount={totalCount} pagination={{ page: pageNum, perPage: perPageNum, total: totalCount }} />
}
