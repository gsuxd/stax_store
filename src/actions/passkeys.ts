'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import {
	generateRegistrationOptions,
	verifyRegistrationResponse,
	generateAuthenticationOptions,
	verifyAuthenticationResponse,
} from '@simplewebauthn/server'
import { isoBase64URL } from '@simplewebauthn/server/helpers'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { logger, throwLogged } from '@/lib/logger'

// Use your actual RP Name and RP ID
const RP_NAME = 'Shop Stax'
// Use window.location.hostname in a real app, but for server actions we need to know the origin
const RP_ID = process.env.NODE_ENV === 'production' ? 'shopstax.com' : 'localhost'
const EXPECTED_ORIGIN = process.env.NODE_ENV === 'production' ? ['https://shopstax.com'] : ['http://localhost:3000', 'http://127.0.0.1:3000']

// Helpers for the challenge cookie
async function getChallengeCookie() {
	const cookieStore = await cookies()
	return cookieStore.get('passkey_challenge')?.value
}

async function setChallengeCookie(challenge: string) {
	const cookieStore = await cookies()
	cookieStore.set('passkey_challenge', challenge, {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
		sameSite: 'lax',
		maxAge: 300, // 5 minutes
		path: '/',
	})
}

async function clearChallengeCookie() {
	const cookieStore = await cookies()
	cookieStore.delete('passkey_challenge')
}

// 1. Generate Registration Options
export async function generateRegistrationOptionsAction() {
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		throw new Error('Debes iniciar sesión para registrar una passkey')
	}

	// Fetch existing passkeys to exclude them
	const { data: existingPasskeys } = await supabase
		.from('passkeys')
		.select('credential_id')
		.eq('user_id', user.id)

	const excludeCredentials = existingPasskeys?.map((pk) => ({
		id: pk.credential_id,
		type: 'public-key' as const,
	}))

	const options = await generateRegistrationOptions({
		rpName: RP_NAME,
		rpID: RP_ID,
		userID: new TextEncoder().encode(user.id),
		userName: user.email ?? 'admin',
		attestationType: 'none',
		excludeCredentials,
		authenticatorSelection: {
			residentKey: 'required',
			// 2.3: exigir verificación de usuario (PIN/biometría).
			userVerification: 'required',
		},
	})

	await setChallengeCookie(options.challenge)

	return options
}

// 2. Verify Registration
export async function verifyRegistrationResponseAction(response: any, friendlyName?: string | null) {
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		throwLogged('verifyRegistrationResponseAction', 'Usuario no autenticado')
	}

	const expectedChallenge = await getChallengeCookie()
	if (!expectedChallenge) {
		logger.warn('verifyRegistrationResponseAction', 'Challenge cookie ausente')
		throw new Error('No se encontró el challenge de validación. Intenta de nuevo.')
	}

	let verification
	try {
		verification = await verifyRegistrationResponse({
			response,
			expectedChallenge,
			expectedOrigin: EXPECTED_ORIGIN,
			expectedRPID: RP_ID,
			requireUserVerification: true,
		})
	} catch (error: any) {
		logger.warn('verifyRegistrationResponseAction', 'Verificación de registro falló', { error: error.message })
		throw new Error(`Fallo en la verificación: ${error.message}`)
	}

	const { verified, registrationInfo } = verification

	if (!verified || !registrationInfo) {
		logger.warn('verifyRegistrationResponseAction', 'Registro no verificado', { userId: user.id })
		throw new Error('La passkey no pudo ser verificada')
	}

	const { credentialDeviceType, credentialBackedUp, credential } = registrationInfo
	const { id, publicKey, counter, transports } = credential

	const serviceClient = createServiceClient()

	const finalName = friendlyName?.trim() ? friendlyName.trim() : `Passkey en ${credentialDeviceType}`

	const newPasskey = {
		user_id: user.id,
		credential_id: id,
		public_key: isoBase64URL.fromBuffer(publicKey),
		webauthn_user_id: user.id,
		counter,
		device_type: credentialDeviceType,
		backed_up: credentialBackedUp,
		friendly_name: finalName,
		transports: transports || [],
	}

	const { error } = await serviceClient.from('passkeys').insert(newPasskey)

	if (error) {
		throwLogged('verifyRegistrationResponseAction', 'Error al guardar la passkey', error, {
			userId: user.id,
		})
	}

	await clearChallengeCookie()

	logger.info('verifyRegistrationResponseAction', 'Passkey registrada', {
		userId: user.id,
		friendlyName: finalName,
	})
	return { ok: true }
}

// 3. Generate Authentication Options
export async function generateAuthenticationOptionsAction() {
	const options = await generateAuthenticationOptions({
		rpID: RP_ID,
		// 2.3: exigir verificación de usuario en login passwordless.
		userVerification: 'required',
	})

	await setChallengeCookie(options.challenge)

	return options
}

// 4. Verify Authentication and Login
export async function verifyAuthenticationResponseAction(response: any) {
	const expectedChallenge = await getChallengeCookie()
	if (!expectedChallenge) {
		logger.warn('verifyAuthenticationResponseAction', 'Challenge cookie ausente')
		throw new Error('No se encontró el challenge de validación. Intenta de nuevo.')
	}

	const serviceClient = createServiceClient()

	const credentialId = response.id
	const { data: passkey, error: dbError } = await serviceClient
		.from('passkeys')
		.select('*')
		.eq('credential_id', credentialId)
		.maybeSingle()

	if (dbError || !passkey) {
		logger.warn('verifyAuthenticationResponseAction', 'Credencial no encontrada', { credentialId })
		throw new Error(`Credencial no encontrada o no está registrada. (ID recibido: ${credentialId})`)
	}

	let verification
	try {
		verification = await verifyAuthenticationResponse({
			response,
			expectedChallenge,
			expectedOrigin: EXPECTED_ORIGIN,
			expectedRPID: RP_ID,
			credential: {
				id: passkey.credential_id,
				publicKey: isoBase64URL.toBuffer(passkey.public_key),
				counter: passkey.counter,
				transports: passkey.transports as any[],
			},
			requireUserVerification: true,
		})
	} catch (error: any) {
		logger.warn('verifyAuthenticationResponseAction', 'Verificación WebAuthn falló', { error: error.message })
		throw new Error(`Fallo en la verificación: ${error.message}`)
	}

	if (!verification.verified) {
		logger.warn('verifyAuthenticationResponseAction', 'Firma no verificada')
		throw new Error('No se pudo verificar la firma de la passkey')
	}

	// Actualizar contador y último uso
	await serviceClient
		.from('passkeys')
		.update({
			counter: verification.authenticationInfo.newCounter,
			last_used_at: new Date().toISOString(),
		})
		.eq('id', passkey.id)

	await clearChallengeCookie()

	// ==========================================
	// Iniciar sesión en Supabase desde el server
	// ==========================================

	const { data: userData, error: userError } = await serviceClient.auth.admin.getUserById(passkey.user_id)
	const userEmail = userData?.user?.email

	if (userError || !userEmail) {
		throwLogged('verifyAuthenticationResponseAction', 'Usuario asociado a passkey no encontrado', userError, {
			passkeyUserId: passkey.user_id,
		})
	}

	// Generamos un magic link (esto crea el token en el sistema de Supabase)
	const { data: linkData, error: linkError } = await serviceClient.auth.admin.generateLink({
		type: 'magiclink',
		email: userEmail,
	})

	if (linkError || !linkData.properties?.action_link) {
		throwLogged('verifyAuthenticationResponseAction', 'No se pudo generar magic link', linkError, {
			email: userEmail,
		})
	}

	// Extraemos el token del action_link
	const url = new URL(linkData.properties.action_link)
	const token = url.searchParams.get('token')
	const type = url.searchParams.get('type') as any

	if (!token) {
		logger.warn('verifyAuthenticationResponseAction', 'Token ausente en magic link')
		throw new Error('Enlace de sesión inválido.')
	}

	// Inicializamos el cliente SSR regular para establecer las cookies
	const supabase = await createClient()

	const { error: verifyError } = await supabase.auth.verifyOtp({
		token_hash: token,
		type: type,
	})

	if (verifyError) {
		throwLogged('verifyAuthenticationResponseAction', 'Error al iniciar sesión con OTP', verifyError, {
			email: userEmail,
		})
	}

	logger.info('verifyAuthenticationResponseAction', 'Login con passkey exitoso', {
		userId: passkey.user_id,
	})
	return { ok: true }
}

// 5. List my passkeys (server action — avoids httpOnly cookie issues in browser)
export async function getMyPasskeysAction() {
	const supabase = await createClient()

	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		return []
	}

	const { data, error } = await supabase
		.from('passkeys')
		// 2.16: minimizamos lo que viaja al cliente — no exponemos
		// public_key, credential_id, counter ni transports innecesariamente.
		.select('id, friendly_name, created_at, last_used_at, device_type, backed_up')
		.eq('user_id', user.id)
		.order('created_at', { ascending: false })

	if (error) {
		throwLogged('getMyPasskeysAction', 'Error al cargar las passkeys', error, {
			userId: user.id,
		})
	}

	return data ?? []
}

// 6. Delete a passkey (server action — avoids httpOnly cookie issues in browser)
export async function deleteMyPasskeyAction(passkeyId: string) {
	const supabase = await createClient()

	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		throw new Error('Debes iniciar sesión para eliminar una passkey')
	}

	const { error } = await supabase
		.from('passkeys')
		.delete()
		.eq('id', passkeyId)
		.eq('user_id', user.id)

	if (error) {
		throwLogged('deleteMyPasskeyAction', 'Error al eliminar la passkey', error, {
			userId: user.id,
			passkeyId,
		})
	}

	logger.info('deleteMyPasskeyAction', 'Passkey eliminada', { passkeyId, userId: user.id })
	revalidatePath('/admin/profile')
}
