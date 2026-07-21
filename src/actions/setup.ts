'use server'

import { redirect } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import { initialSuperadminSchema } from './schema/setup.schema'

// ── Check ───────────────────────────────────────────────

export async function checkSuperadminExists(): Promise<boolean> {
  const serviceClient = createServiceClient()

  const { count, error } = await serviceClient
    .from('admin_profile')
    .select('id', { count: 'exact', head: true })
    .eq('role', 'superadmin')

  if (error) {
    logger.error('checkSuperadminExists', 'Error consultando admin_profile', { error: error.message })
    return false
  }

  return (count ?? 0) > 0
}

// ── Create ──────────────────────────────────────────────

export async function createInitialSuperadmin(formData: FormData) {
  const raw = {
    email: String(formData.get('email') ?? '').trim(),
    password: String(formData.get('password') ?? ''),
    confirmPassword: String(formData.get('confirmPassword') ?? ''),
  }

  const parsed = initialSuperadminSchema.safeParse(raw)

  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message ?? 'Datos inválidos'
    return redirect(`/login?message=${encodeURIComponent(firstError)}`)
  }

  const { email, password } = parsed.data

  // ── Anti-race-condition: double-check que siga sin haber superadmin ──
  const exists = await checkSuperadminExists()
  if (exists) {
    return redirect('/login?message=Ya existe un superadministrador. Usa el formulario de inicio de sesión.')
  }

  const serviceClient = createServiceClient()

  // ── Crear usuario en Supabase Auth ──
  const { data: authData, error: authError } = await serviceClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: 'Superadmin',
    },
    app_metadata: {
      stax_role: 'superadmin',
    },
  })

  if (authError || !authData.user) {
    logger.error('createInitialSuperadmin', 'No se pudo crear el usuario auth', {
      error: authError?.message,
      email,
    })
    return redirect(`/login?message=${encodeURIComponent(authError?.message ?? 'No se pudo crear el usuario')}`)
  }

  const userId = authData.user.id

  // ── Insertar en admin_profile con rol superadmin ──
  const { error: profileError } = await serviceClient
    .from('admin_profile')
    .insert({ id: userId, role: 'superadmin' })

  if (profileError) {
    // Rollback: eliminar el usuario de auth si falla el insert del perfil
    logger.error('createInitialSuperadmin', 'Fallo insert admin_profile, rollback OK', {
      error: profileError.message,
      userId,
    })
    await serviceClient.auth.admin.deleteUser(userId)
    return redirect('/login?message=Error al crear el perfil de superadministrador. Intenta de nuevo.')
  }

  logger.info('createInitialSuperadmin', 'Superadmin inicial creado', { userId, email })
  return redirect('/login?message=Superadministrador creado exitosamente. Inicia sesión para continuar.')
}
