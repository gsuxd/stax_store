'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase/server'

// ── Schema ──────────────────────────────────────────────

const initialSuperadminSchema = z
  .object({
    email: z.string().email('Correo electrónico inválido'),
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  })

// ── Check ───────────────────────────────────────────────

export async function checkSuperadminExists(): Promise<boolean> {
  const serviceClient = createServiceClient()

  const { count, error } = await serviceClient
    .from('admin_profile')
    .select('id', { count: 'exact', head: true })
    .eq('role', 'superadmin')

  if (error) {
    console.error('checkSuperadminExists error:', error)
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
    const firstError = parsed.error.errors[0]?.message ?? 'Datos inválidos'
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
    return redirect(`/login?message=${encodeURIComponent(authError?.message ?? 'No se pudo crear el usuario')}`)
  }

  const userId = authData.user.id

  // ── Insertar en admin_profile con rol superadmin ──
  const { error: profileError } = await serviceClient
    .from('admin_profile')
    .insert({ id: userId, role: 'superadmin' })

  if (profileError) {
    // Rollback: eliminar el usuario de auth si falla el insert del perfil
    console.error('createInitialSuperadmin profile insert error:', profileError)
    await serviceClient.auth.admin.deleteUser(userId)
    return redirect('/login?message=Error al crear el perfil de superadministrador. Intenta de nuevo.')
  }

  return redirect('/login?message=Superadministrador creado exitosamente. Inicia sesión para continuar.')
}
