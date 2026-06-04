'use server'

import { createClient } from '@/lib/supabase/server'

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
		return { ok: false, message: signInError.message }
	}

	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		return { ok: false, message: 'No se pudo completar el inicio de sesión.' }
	}

	const { data: adminProfile, error } = await supabase
		.from('admin_profile')
		.select('role')
		.eq('id', user.id)
		.maybeSingle()

	if (error || !adminProfile || !ADMIN_ROLES.has(adminProfile.role)) {
		await supabase.auth.signOut()
		return { ok: false, message: 'La cuenta autenticada no tiene permisos de administrador.' }
	}

	return { ok: true }
}