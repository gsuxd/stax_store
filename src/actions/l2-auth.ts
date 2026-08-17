'use server'

import { cookies } from 'next/headers'
import { generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server'
import { isoBase64URL } from '@simplewebauthn/server/helpers'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { logger, throwLogged } from '@/lib/logger'
import { SignJWT, jwtVerify } from 'jose'

const RP_ID = process.env.NODE_ENV === 'production' ? 'shopstax.com' : 'localhost'
const EXPECTED_ORIGIN = process.env.NODE_ENV === 'production' ? ['https://shopstax.com'] : ['http://localhost:3000', 'http://127.0.0.1:3000']

// P0-1: clave JWT dedicada. Falla en arranque si falta — nunca usar fallback
// porque un valor por defecto público (como era antes) permitía a un atacante
// firmar tokens L2 y bypassear la verificación.
function getJwtSecret(): Uint8Array {
  const raw = process.env.L2_JWT_SECRET
  if (!raw || raw.length < 32) {
    throw new Error(
      'L2_JWT_SECRET no está configurada o es demasiado corta (mínimo 32 bytes). ' +
        'Configúrala en .env antes de continuar.',
    )
  }
  return new TextEncoder().encode(raw)
}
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
			// P0-9: además de verificar firma y expiración, exigimos que el
			// `sub` del token coincida con el usuario actual. Sin esto, una
			// cookie stax_sudo_token filtrada del usuario A sirve para B.
			const payload = await jwtVerify<{ sub?: string; sudo?: boolean }>(
				token,
				getJwtSecret(),
			)
			hasActiveSudo = Boolean(payload.payload.sudo) && payload.payload.sub === user.id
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
		// P1-1: exigir verificación de usuario (PIN/biometría). Antes era
		// 'preferred' lo que permitía autenticadores sin UV completar L2.
		userVerification: 'required',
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

	// P1-1: scoping de la passkey al usuario actual en la query inicial evita
	// que el log/branch posterior diferencie "no encontrada" vs "de otro
	// usuario" — siempre mensaje genérico.
	const supabase = await createClient()
	const { data: { user } } = await supabase.auth.getUser()
	if (!user || passkey.user_id !== user.id) {
		logger.warn('verifyL2AuthenticationResponseAction', 'Verificación fallida', {
			hasUser: Boolean(user),
		})
		throw new Error('Verificación fallida.')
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
			// P1-1: exigimos UV también al verificar.
			requireUserVerification: true,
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
		.sign(getJwtSecret())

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
 *
 * P0-2: ya no se omite la verificación cuando el admin no tiene passkeys.
 * El bootstrap (forzar registro de la primera passkey antes de la primera
 * mutación sensible) se gestiona en la UI del admin layout, que detecta
 * admin sin passkeys y muestra el flujo de registro obligatorio.
 */
export async function requireL2AuthServer() {
	const supabase = await createClient()
	const { data: { user } } = await supabase.auth.getUser()

	if (!user) {
		// Sin sesión: la auth la chequea el caller (e.g. requireAdminSession);
		// aquí solo decimos que L2 no se puede verificar.
		throw new Error('L2_AUTH_REQUIRED')
	}

	const status = await checkL2AuthStatusAction()

	if (!status.hasPasskeys) {
		// El admin nunca registró una passkey. Bloqueamos la acción sensible:
		// el caller debe pasar primero por el flujo de registro obligatorio.
		throw new Error('L2_AUTH_REQUIRED')
	}

	if (status.requiresL2) {
		throw new Error('L2_AUTH_REQUIRED')
	}

	return true
}
