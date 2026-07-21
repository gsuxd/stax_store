"use server"

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])

function getField(formData: FormData, name: string) {
	return String(formData.get(name) ?? '').trim()
}

async function requireAdminSession() {
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		redirect('/login')
	}

	const { data: adminProfile } = await supabase
		.from('admin_profile')
		.select('role')
		.eq('id', user.id)
		.maybeSingle()

	if (!adminProfile || !ADMIN_ROLES.has(adminProfile.role)) {
		redirect('/admin')
	}

	return { supabase, user }
}

export async function updateAdminProfile(formData: FormData) {
	const { supabase } = await requireAdminSession()
	const fullName = getField(formData, 'full_name')
	const dni = getField(formData, 'dni')
	const phoneNumber = getField(formData, 'phone_number')
	const shippingAddress = getField(formData, 'shipping_address')

	if (!fullName || !dni) {
		logger.warn('updateAdminProfile', 'Datos incompletos', { hasFullName: Boolean(fullName), hasDni: Boolean(dni) })
		redirect('/admin/profile?error=Completa tu nombre y DNI/RIF')
	}

	const { error } = await supabase.auth.updateUser({
		data: {
			full_name: fullName,
			dni,
			phone_number: phoneNumber || null,
			shipping_address: shippingAddress || null,
		},
	})

	if (error) {
		logger.error('updateAdminProfile', 'Fallo al actualizar datos', { error: error.message })
		redirect(`/admin/profile?error=${encodeURIComponent(error.message)}`)
	}

	logger.info('updateAdminProfile', 'Perfil actualizado')
	revalidatePath('/admin/profile')
	redirect('/admin/profile?message=Datos actualizados correctamente')
}

export async function updateAdminPassword(formData: FormData) {
	const { supabase } = await requireAdminSession()
	const password = getField(formData, 'password')
	const confirmPassword = getField(formData, 'confirm_password')

	if (password.length < 8) {
		logger.warn('updateAdminPassword', 'Contraseña muy corta', { length: password.length })
		redirect('/admin/profile?error=La contraseña debe tener al menos 8 caracteres')
	}

	if (password !== confirmPassword) {
		logger.warn('updateAdminPassword', 'Contraseñas no coinciden')
		redirect('/admin/profile?error=Las contraseñas no coinciden')
	}

	const { error } = await supabase.auth.updateUser({ password })

	if (error) {
		logger.error('updateAdminPassword', 'Fallo al actualizar contraseña', { error: error.message })
		redirect(`/admin/profile?error=${encodeURIComponent(error.message)}`)
	}

	logger.info('updateAdminPassword', 'Contraseña actualizada')
	revalidatePath('/admin/profile')
	redirect('/admin/profile?message=Contraseña actualizada correctamente')
}