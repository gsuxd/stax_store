"use server"

import { createServiceClient, createClient } from '@/lib/supabase/server'
import { cacheLife, cacheTag, revalidatePath, revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { Database } from '@/types/database.types'
import { logger } from '@/lib/logger'
import { requireL2AuthServer } from './l2-auth'

function parsePaymentTypes(value: FormDataEntryValue | null): string[] {
  if (!value || typeof value !== 'string') return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === 'string' && t.trim().length > 0) : []
  } catch {
    return []
  }
}

function parseNationalShippingCompanies(value: FormDataEntryValue | null): string[] {
  if (!value || typeof value !== 'string') return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === 'string' && t.trim().length > 0) : []
  } catch {
    return []
  }
}

export async function updateSiteSettings(formData: FormData) {
  const registration_open = formData.has('registration_open')
  const maintenance_mode = formData.has('maintenance_mode')
  const session_duration_minutes = Number(formData.get('session_duration_minutes') || 120)
  const max_login_attempts = Number(formData.get('max_login_attempts') || 5)
  const whatsapp_number = (formData.get('whatsapp_number') as string)?.trim() || null
  const payment_types_usd = parsePaymentTypes(formData.get('payment_types_usd'))
  const payment_types_ves = parsePaymentTypes(formData.get('payment_types_ves'))
  const national_shipping_companies = parseNationalShippingCompanies(formData.get('national_shipping_companies'))

  try {
    await requireL2AuthServer()
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'L2_AUTH_REQUIRED') {
      logger.warn('updateSiteSettings', 'L2 requerido')
      redirect(`/admin/settings?error=Acción%20bloqueada:%20Autenticación%20Nivel%202%20(Passkey)%20requerida.`)
    }
    throw error
  }

  // P0-10: settings globales son de superadmin únicamente (whatsapp_number,
  // maintenance_mode, payment_types, etc.). Un admin sin rol superadmin ya
  // no debe poder modificar estos valores aunque tenga L2 activo.
  const authed = await createClient()
  const { data: { user } } = await authed.auth.getUser()
  if (!user) {
    redirect('/login')
  }
  const { data: profile } = await authed
    .from('admin_profile')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.role !== 'superadmin') {
    logger.warn('updateSiteSettings', 'Acceso denegado — requiere superadmin', {
      userId: user.id,
      role: profile?.role ?? null,
    })
    redirect('/admin/settings?error=Solo%20superadmin%20puede%20modificar%20la%20configuraci%C3%B3n%20global.')
  }

  const service = createServiceClient()
  const updatePayload: Record<string, unknown> = {
    registration_open,
    maintenance_mode,
    session_duration_minutes,
    max_login_attempts,
    whatsapp_number,
    payment_types_usd,
    payment_types_ves,
    national_shipping_companies,
  }

  const { error } = await service
    .from('global_settings')
    .update(updatePayload as any)
    .eq('id', 1)

  // If update didn't find a row, insert one with safe defaults for required columns
  if (error && error.code !== '0') {
    // try insert as fallback
    const insertPayload: Record<string, unknown> = {
      id: 1,
      current_bcv_rate: 0,
      is_manual_override: false,
      last_updated_at: new Date().toISOString(),
      ...updatePayload,
    }

    const { error: insertErr } = await service.from('global_settings').insert(insertPayload as any)

    if (insertErr) {
      logger.error('updateSiteSettings', 'Fallo al insertar settings (fallback)', { error: insertErr.message })
      redirect(`/admin/settings?error=${encodeURIComponent(insertErr.message)}`)
    }
  } else if (error) {
    logger.error('updateSiteSettings', 'Fallo al actualizar settings', { error: error.message })
    redirect(`/admin/settings?error=${encodeURIComponent(error.message)}`)
  }

  if (error) {
    redirect(`/admin/settings?error=${encodeURIComponent(error.message)}`)
  }

  logger.info('updateSiteSettings', 'Configuración guardada')
  revalidatePath('/admin/settings')
  revalidatePath('/')
  revalidatePath('/register')
  revalidatePath('/cart')
  revalidateTag('site-settings', 'max')
  redirect('/admin/settings?message=Configuración%20guardada')
}

export async function getSiteSettings() {
  'use cache'
  cacheLife('storefront')
  cacheTag('site-settings')

  const service = createServiceClient()
  const { data } = await service.from('global_settings').select('*').eq('id', 1).maybeSingle()

  if (!data) {
    return {
      registration_open: true,
      maintenance_mode: false,
      session_duration_minutes: 120,
      max_login_attempts: 5,
      whatsapp_number: null,
      payment_types_usd: [],
      payment_types_ves: [],
      national_shipping_companies: [],
    }
  }

  return data
}
