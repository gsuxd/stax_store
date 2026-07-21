"use server"

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import { requireL2AuthServer } from './l2-auth'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])
const MANAGED_ROLES = new Set(['customer', 'admin'])
const BAN_DURATION = '876000h'

function getText(formData: FormData, name: string) {
	return String(formData.get(name) ?? '').trim()
}

function getSelectedIds(formData: FormData) {
	return formData.getAll('selectedIds').map((value) => String(value).trim()).filter(Boolean)
}

async function getCurrentAdminContext() {
	const authClient = await createClient()
	const {
		data: { user },
	} = await authClient.auth.getUser()

	if (!user) {
		redirect('/login')
	}

	const { data: adminProfile, error } = await authClient
		.from('admin_profile')
		.select('role')
		.eq('id', user.id)
		.maybeSingle()

	if (error || !adminProfile || !ADMIN_ROLES.has(adminProfile.role)) {
		redirect('/')
	}

	return { authClient, userId: user.id, role: adminProfile.role as 'admin' | 'superadmin' }
}

function buildReturnUrl(formData: FormData, defaults: { message?: string; error?: string } = {}) {
	const params = new URLSearchParams()
	const role = getText(formData, 'return_role')
	const dni = getText(formData, 'return_dni')
	const name = getText(formData, 'return_name')

	if (role) params.set('role', role)
	if (dni) params.set('dni', dni)
	if (name) params.set('name', name)
	if (defaults.message) params.set('message', defaults.message)
	if (defaults.error) params.set('error', defaults.error)

	const query = params.toString()
	return query ? `/admin/users?${query}` : '/admin/users'
}

export async function createManagedUser(formData: FormData) {
	const { authClient, role: currentRole } = await getCurrentAdminContext()

	try {
		await requireL2AuthServer()
	} catch (e: any) {
		if (e.message === 'L2_AUTH_REQUIRED') {
			logger.warn('createManagedUser', 'L2 requerido')
			redirect(buildReturnUrl(formData, { error: 'Acción bloqueada: Autenticación Nivel 2 (Passkey) requerida.' }))
		}
		throw e
	}

	const serviceClient = createServiceClient()

	const email = getText(formData, 'email')
	const password = getText(formData, 'password')
	const fullName = getText(formData, 'full_name')
	const dni = getText(formData, 'dni')
	const phoneNumber = getText(formData, 'phone_number')
	const shippingAddress = getText(formData, 'shipping_address')
	const requestedRole = getText(formData, 'role')

	if (!email || !password || !fullName || !dni) {
		logger.warn('createManagedUser', 'Datos incompletos')
		redirect(buildReturnUrl(formData, { error: 'Completa email, contraseña, nombre y DNI/RIF' }))
	}

	if (requestedRole && !MANAGED_ROLES.has(requestedRole)) {
		logger.warn('createManagedUser', 'Rol inválido', { requestedRole })
		redirect(buildReturnUrl(formData, { error: 'Rol inválido' }))
	}

	const normalizedRole = requestedRole || 'customer'
	if (currentRole !== 'superadmin' && normalizedRole !== 'customer') {
		logger.warn('createManagedUser', 'Intento de crear admin sin ser superadmin', {
			currentRole,
			normalizedRole,
		})
		redirect(buildReturnUrl(formData, { error: 'Solo el superadmin puede crear administradores' }))
	}

	if (normalizedRole === 'superadmin') {
		logger.warn('createManagedUser', 'Intento de crear superadmin')
		redirect(buildReturnUrl(formData, { error: 'No se pueden crear superadministradores' }))
	}

	const { data, error } = await serviceClient.auth.admin.createUser({
		email,
		password,
		email_confirm: true,
		user_metadata: {
			full_name: fullName,
			dni,
			phone_number: phoneNumber || null,
			shipping_address: shippingAddress || null,
		},
		app_metadata: {
			stax_role: normalizedRole,
		},
	})

	if (error || !data.user) {
		logger.error('createManagedUser', 'No se pudo crear el usuario', {
			error: error?.message,
			email,
			role: normalizedRole,
		})
		redirect(buildReturnUrl(formData, { error: error?.message ?? 'No se pudo crear el usuario' }))
	}

	const userId = data.user.id
	const isAdminAccount = normalizedRole === 'admin'

	if (isAdminAccount) {
		const { error: profileError } = await serviceClient.from('admin_profile').insert({
			id: userId,
			role: 'admin',
		})

		if (profileError) {
			await serviceClient.auth.admin.deleteUser(userId)
			logger.error('createManagedUser', 'Fallo insert admin_profile, rollback OK', {
				error: profileError.message,
				userId,
			})
			redirect(buildReturnUrl(formData, { error: profileError.message }))
		}
	} else {
		const { error: profileError } = await serviceClient.from('customer_profile').insert({
			id: userId,
			dni,
			full_name: fullName,
			phone_number: phoneNumber || null,
			shipping_address: shippingAddress || null,
		})

		if (profileError) {
			await serviceClient.auth.admin.deleteUser(userId)
			logger.error('createManagedUser', 'Fallo insert customer_profile, rollback OK', {
				error: profileError.message,
				userId,
			})
			redirect(buildReturnUrl(formData, { error: profileError.message }))
		}
	}

	logger.info('createManagedUser', 'Usuario creado', { userId, role: normalizedRole, email })
	revalidatePath('/admin/users')
	redirect(buildReturnUrl(formData, { message: 'Usuario creado correctamente' }))
}

export async function bulkBanUsers(formData: FormData) {
	const { authClient, userId: currentUserId, role: currentRole } = await getCurrentAdminContext()

	try {
		await requireL2AuthServer()
	} catch (e: any) {
		if (e.message === 'L2_AUTH_REQUIRED') {
			logger.warn('bulkBanUsers', 'L2 requerido')
			redirect(buildReturnUrl(formData, { error: 'Acción bloqueada: Autenticación Nivel 2 (Passkey) requerida.' }))
		}
		throw e
	}

	const serviceClient = createServiceClient()
	const selectedIds = getSelectedIds(formData)

	if (selectedIds.length === 0) {
		logger.warn('bulkBanUsers', 'Sin seleccionados')
		redirect(buildReturnUrl(formData, { error: 'Selecciona al menos un usuario' }))
	}

	if (selectedIds.includes(currentUserId)) {
		logger.warn('bulkBanUsers', 'Intento de autobaneo')
		redirect(buildReturnUrl(formData, { error: 'No puedes banear tu propia cuenta' }))
	}

	const { data: adminProfiles, error } = await authClient
		.from('admin_profile')
		.select('id, role')
		.in('id', selectedIds)

	if (error) {
		logger.error('bulkBanUsers', 'Error consultando admin_profile', { error: error.message })
		redirect(buildReturnUrl(formData, { error: error.message }))
	}

	const adminIds = new Set((adminProfiles ?? []).map((profile) => profile.id))
	if (currentRole !== 'superadmin' && adminIds.size > 0) {
		logger.warn('bulkBanUsers', 'Intento de banear admins sin ser superadmin', {
			currentRole,
			adminCount: adminIds.size,
		})
		redirect(buildReturnUrl(formData, { error: 'Solo el superadmin puede banear administradores' }))
	}

	for (const userId of selectedIds) {
		if (userId === currentUserId) continue
		await serviceClient.auth.admin.updateUserById(userId, { ban_duration: BAN_DURATION })
	}

	logger.info('bulkBanUsers', 'Baneo masivo', { count: selectedIds.length })
	revalidatePath('/admin/users')
	redirect(buildReturnUrl(formData, { message: `Se banearon ${selectedIds.length} cuentas` }))
}

export async function bulkDeleteUsers(formData: FormData) {
	const { authClient, userId: currentUserId, role: currentRole } = await getCurrentAdminContext()

	try {
		await requireL2AuthServer()
	} catch (e: any) {
		if (e.message === 'L2_AUTH_REQUIRED') {
			logger.warn('bulkDeleteUsers', 'L2 requerido')
			redirect(buildReturnUrl(formData, { error: 'Acción bloqueada: Autenticación Nivel 2 (Passkey) requerida.' }))
		}
		throw e
	}

	const serviceClient = createServiceClient()
	const selectedIds = getSelectedIds(formData)

	if (selectedIds.length === 0) {
		logger.warn('bulkDeleteUsers', 'Sin seleccionados')
		redirect(buildReturnUrl(formData, { error: 'Selecciona al menos un usuario' }))
	}

	if (selectedIds.includes(currentUserId)) {
		logger.warn('bulkDeleteUsers', 'Intento de autoeliminación')
		redirect(buildReturnUrl(formData, { error: 'No puedes eliminar tu propia cuenta' }))
	}

	const { data: adminProfiles, error } = await authClient
		.from('admin_profile')
		.select('id, role')
		.in('id', selectedIds)

	if (error) {
		logger.error('bulkDeleteUsers', 'Error consultando admin_profile', { error: error.message })
		redirect(buildReturnUrl(formData, { error: error.message }))
	}

	const adminIds = new Set((adminProfiles ?? []).map((profile) => profile.id))
	if (currentRole !== 'superadmin' && adminIds.size > 0) {
		logger.warn('bulkDeleteUsers', 'Intento de eliminar admins sin ser superadmin', {
			currentRole,
			adminCount: adminIds.size,
		})
		redirect(buildReturnUrl(formData, { error: 'Solo el superadmin puede eliminar administradores' }))
	}

	for (const userId of selectedIds) {
		if (userId === currentUserId) continue
		await serviceClient.auth.admin.deleteUser(userId)
	}

	logger.info('bulkDeleteUsers', 'Eliminación masiva', { count: selectedIds.length })
	revalidatePath('/admin/users')
	redirect(buildReturnUrl(formData, { message: `Se eliminaron ${selectedIds.length} cuentas` }))
}