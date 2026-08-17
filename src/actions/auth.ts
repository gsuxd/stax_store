'use server'

import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])

export type AdminPasswordSignInResult =
	| { ok: true }
	| { ok: false; message: string }

export async function signInAdminWithPassword(email: string, password: string): Promise<AdminPasswordSignInResult> {
	const supabase = await createClient()

	const { error: signInError } = await supabase.auth.signInWithPassword({
		email: email.trim(),
		password,
	})

	if (signInError) {
		// 2.14: mensaje genérico para no revelar si el email existe o no.
		logger.warn('signInAdminWithPassword', 'Credenciales inválidas o sin permisos', {
			email: email.trim(),
		})
		return { ok: false, message: 'Credenciales inválidas o sin permisos.' }
	}

	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		logger.warn('signInAdminWithPassword', 'No se pudo obtener usuario tras login')
		return { ok: false, message: 'Credenciales inválidas o sin permisos.' }
	}

	const { data: adminProfile, error } = await supabase
		.from('admin_profile')
		.select('role')
		.eq('id', user.id)
		.maybeSingle()

	if (error || !adminProfile || !ADMIN_ROLES.has(adminProfile.role)) {
		logger.warn('signInAdminWithPassword', 'Cuenta sin permisos de admin', {
			userId: user.id,
			hasProfile: Boolean(adminProfile),
			role: adminProfile?.role,
		})
		// scope:'local' solo limpia cookies locales sin revocar TODAS las
		// sesiones del usuario en Supabase Auth. Usar scope global
		// rompería sesiones paralelas (ej. customerPage fixture).
		await supabase.auth.signOut({ scope: 'local' })
		return { ok: false, message: 'Credenciales inválidas o sin permisos.' }
	}

	logger.info('signInAdminWithPassword', 'Login admin exitoso', { userId: user.id, role: adminProfile.role })
	return { ok: true }
}

export async function signInTestUser(email: string, password: string): Promise<AdminPasswordSignInResult> {
	// 2.15: este action es solo para tests e2e; nunca debe ser invocable
	// en producción desde un handler real. Si NODE_ENV=production, fallamos
	// explícitamente para que cualquier handler que lo exponga sea obvio.
	if (process.env.NODE_ENV === 'production') {
		logger.error('signInTestUser', 'Invocado en producción — bloqueado')
		throw new Error('signInTestUser no está disponible en producción.')
	}

	const supabase = await createClient()

	const { error: signInError } = await supabase.auth.signInWithPassword({
		email: email.trim(),
		password,
	})

	if (signInError) {
		return { ok: false, message: signInError.message }
	}

	return { ok: true }
}