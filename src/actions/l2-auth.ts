'use server'

import { cookies } from 'next/headers'
import { generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server'
import { isoBase64URL } from '@simplewebauthn/server/helpers'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { logger, throwLogged } from '@/lib/logger'
import { SignJWT, jwtVerify } from 'jose'

const RP_ID = process.env.NODE_ENV === 'production' ? 'shopstax.com' : 'localhost'
const EXPECTED_ORIGIN = process.env.NODE_ENV === 'production' ? ['https://shopstax.com'] : ['http://localhost:3000', 'http://127.0.0.1:3000']
const JWT_SECRET = new TextEncoder().encode(process.env.SUPABASE_SECRET_KEY || 'stax_default_secret_key')
const SUDO_COOKIE_NAME = 'stax_sudo_token'
const CHALLENGE_COOKIE_NAME = 'l2_passkey_challenge'
const SUDO_DURATION_MINUTES = 15

async function getChallengeCookie() {
	const cookieStore = await cookies()
	return cookieStore.get(CHALLENGE_COOKIE_NAME)?.value
}

async function setChallengeCookie(challenge: string) {
	const cookieStore = await cookies()
	cookieStore.set(CHALLENGE_COOKIE_NAME, challenge, {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
		sameSite: 'lax',
		maxAge: 300,
		path: '/',
	})
}

async function clearChallengeCookie() {
	const cookieStore = await cookies()
	cookieStore.delete(CHALLENGE_COOKIE_NAME)
}

/**
 * Checks if the user needs L2 Auth.
 * Returns { requiresL2: boolean, hasPasskeys: boolean }
 */
export async function checkL2AuthStatusAction() {
	const supabase = await createClient()
	const { data: { user } } = await supabase.auth.getUser()
	if (!user) return { requiresL2: false, hasPasskeys: false }

	// Verifica si hay token L2 activo
	const cookieStore = await cookies()
	const token = cookieStore.get(SUDO_COOKIE_NAME)?.value
	
	let hasActiveSudo = false
	if (token) {
		try {
			await jwtVerify(token, JWT_SECRET)
			hasActiveSudo = true
		} catch (e) {
			// Token inválido o expirado
		}
	}

	if (hasActiveSudo) {
		return { requiresL2: false, hasPasskeys: true }
	}

	// Verifica si tiene passkeys configuradas
	const { count } = await supabase
		.from('passkeys')
		.select('id', { count: 'exact', head: true })
		.eq('user_id', user.id)

	const hasPasskeys = (count ?? 0) > 0

	return {
		requiresL2: hasPasskeys,
		hasPasskeys,
	}
}

export async function generateL2AuthenticationOptionsAction() {
	const supabase = await createClient()
	const { data: { user } } = await supabase.auth.getUser()

	if (!user) {
		throwLogged('generateL2AuthenticationOptionsAction', 'Usuario no autenticado')
	}

	const { data: userPasskeys } = await supabase
		.from('passkeys')
		.select('credential_id')
		.eq('user_id', user.id)

	if (!userPasskeys || userPasskeys.length === 0) {
		logger.warn('generateL2AuthenticationOptionsAction', 'Sin passkeys', { userId: user.id })
		throw new Error('No tienes passkeys registradas.')
	}

	const allowCredentials = userPasskeys.map((pk) => ({
		id: pk.credential_id,
		type: 'public-key' as const,
	}))

	const options = await generateAuthenticationOptions({
		rpID: RP_ID,
		allowCredentials,
		userVerification: 'preferred',
	})

	await setChallengeCookie(options.challenge)

	return options
}

export async function verifyL2AuthenticationResponseAction(response: any) {
	const expectedChallenge = await getChallengeCookie()
	if (!expectedChallenge) {
		logger.warn('verifyL2AuthenticationResponseAction', 'Challenge cookie ausente')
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
		logger.warn('verifyL2AuthenticationResponseAction', 'Passkey no encontrada', { credentialId })
		throw new Error(`Passkey no encontrada en tu cuenta.`)
	}

	// Verificar si la passkey pertenece al usuario actual
	const supabase = await createClient()
	const { data: { user } } = await supabase.auth.getUser()
	if (passkey.user_id !== user?.id) {
		logger.warn('verifyL2AuthenticationResponseAction', 'Passkey de otro usuario', {
			passkeyUserId: passkey.user_id,
			currentUserId: user?.id,
		})
		throw new Error('Esta passkey no pertenece a tu usuario actual.')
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
			requireUserVerification: false,
		})
	} catch (error: any) {
		logger.warn('verifyL2AuthenticationResponseAction', 'Verificación WebAuthn falló', { error: error.message })
		throw new Error(`Fallo en la verificación: ${error.message}`)
	}

	if (!verification.verified) {
		logger.warn('verifyL2AuthenticationResponseAction', 'Firma no verificada', { userId: user?.id })
		throw new Error('No se pudo verificar la firma de la passkey')
	}

	// Actualizar contador
	await serviceClient
		.from('passkeys')
		.update({
			counter: verification.authenticationInfo.newCounter,
			last_used_at: new Date().toISOString(),
		})
		.eq('id', passkey.id)

	await clearChallengeCookie()

	// Emitir token L2
	const token = await new SignJWT({ sub: user.id, sudo: true })
		.setProtectedHeader({ alg: 'HS256' })
		.setIssuedAt()
		.setExpirationTime(`${SUDO_DURATION_MINUTES}m`)
		.sign(JWT_SECRET)

	const cookieStore = await cookies()
	cookieStore.set(SUDO_COOKIE_NAME, token, {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
		sameSite: 'lax',
		maxAge: SUDO_DURATION_MINUTES * 60,
		path: '/',
	})

	logger.info('verifyL2AuthenticationResponseAction', 'L2 auth exitoso', { userId: user?.id })
	return { ok: true }
}

/**
 * Función a llamar dentro de cualquier Server Action que requiera seguridad L2.
 * Lanza un error genérico si no se aprueba.
 */
export async function requireL2AuthServer() {
	const status = await checkL2AuthStatusAction()
	
	if (!status.hasPasskeys) {
		// Si no tiene passkeys, omitimos la verificación L2 (permitimos continuar).
		return true
	}

	if (status.requiresL2) {
		throw new Error('L2_AUTH_REQUIRED')
	}

	return true
}
