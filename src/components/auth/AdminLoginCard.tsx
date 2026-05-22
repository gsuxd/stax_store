'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { ArrowRight, KeyRound, LockKeyhole } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { startAuthentication, browserSupportsWebAuthn } from '@simplewebauthn/browser'
import { generateAuthenticationOptionsAction, verifyAuthenticationResponseAction } from '@/actions/passkeys'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])

type AdminLoginCardProps = {
	initialMessage?: string | null
}

export default function AdminLoginCard({ initialMessage }: AdminLoginCardProps) {
	const router = useRouter()
	const [supabase] = useState(() => createClient())
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [message, setMessage] = useState<string | null>(initialMessage ?? null)
	const [action, setAction] = useState<'password' | 'passkey' | null>(null)
	const [passkeySupported, setPasskeySupported] = useState(true)
	const [mounted, setMounted] = useState(false)

	useEffect(() => {
		setMounted(true)
		setPasskeySupported(browserSupportsWebAuthn())
	}, [])

	async function ensureAdminAccess() {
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
			return {
				ok: false,
				message: 'La cuenta autenticada no tiene permisos de administrador.',
			}
		}

		return { ok: true as const }
	}

	function goToAdminPanel() {
		router.replace('/admin')
		router.refresh()
	}

	async function handlePasswordSignIn(event?: React.FormEvent<HTMLFormElement>) {
		if (event) event.preventDefault()
		setAction('password')
		setMessage(null)

		const { error } = await supabase.auth.signInWithPassword({
			email: email.trim(),
			password,
		})

		if (error) {
			setMessage(error.message)
			setAction(null)
			return
		}

		const access = await ensureAdminAccess()
		if (!access.ok) {
			setMessage(access.message)
			setAction(null)
			return
		}

		goToAdminPanel()
	}

	async function handlePasskeySignIn() {
		setAction('passkey')
		setMessage(null)

		try {
			// 1. Obtener opciones de autenticación desde el servidor
			const options = await generateAuthenticationOptionsAction()

			// 2. Pedir al navegador validar la passkey
			const authResp = await startAuthentication({ optionsJSON: options })

			// 3. Verificar y establecer sesión en el servidor
			const verification = await verifyAuthenticationResponseAction(authResp)

			if (!verification.ok) {
				throw new Error('La passkey no pudo ser verificada')
			}

			// Validar permisos de administrador (la sesión ya se creó por el Server Action en las cookies)
			const access = await ensureAdminAccess()
			if (!access.ok) {
				setMessage(access.message)
				setAction(null)
				return
			}

			goToAdminPanel()
		} catch (err: any) {
			if (err.name === 'NotAllowedError') {
				setMessage('Autenticación cancelada o bloqueada.')
			} else {
				setMessage(err.message ?? 'Error al iniciar sesión con passkey')
			}
			setAction(null)
		}
	}

	return (
		<section className="flex w-full items-center justify-center lg:w-[54%]">
			<div className="stx-hover-lift w-full max-w-md rounded-[28px] border border-white/70 bg-white/92 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur sm:p-8">
				<div className="mb-8 lg:hidden">
					<Link href="/" style={{ fontFamily: 'var(--font-display)' }} className="inline-flex items-center gap-2 text-2xl font-black tracking-[-0.04em] text-[#0047AB]">
						Stax<span className="text-[#1c1c1c]">Store</span>
					</Link>
					<p className="mt-3 text-sm leading-6 text-[#4a4a4a]">Acceso al panel de administración.</p>
				</div>

				<div className="hidden lg:block">
					<p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#0047AB]">Inicio de sesión</p>
					<h2 style={{ fontFamily: 'var(--font-display)' }} className="mt-3 text-3xl font-black tracking-[-0.04em] text-[#1c1c1c]">
						Bienvenido de vuelta
					</h2>
					<p className="mt-3 text-sm leading-6 text-[#4a4a4a]">
						Usa tu contraseña o una passkey registrada para acceder al panel de administración.
					</p>
				</div>

				{message ? (
					<div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
						{message}
					</div>
				) : null}

				{!passkeySupported ? (
					<div className="mt-6 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs leading-5 text-sky-800">
						Este navegador no expone WebAuthn. Podrás entrar con contraseña, pero la opción de passkey no estará disponible aquí.
					</div>
				) : null}

				<form onSubmit={handlePasswordSignIn} className="mt-6 space-y-5">
					<div className="space-y-2">
						<label htmlFor="email" className="text-sm font-semibold text-[#1c1c1c]">
							Correo electrónico
						</label>
						<div className="relative">
							<input
								id="email"
								name="email"
								type="email"
								autoComplete="email"
								placeholder="admin@staxstore.com"
								required
								value={email}
								onChange={(event) => setEmail(event.target.value)}
								className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 pr-12 text-sm text-[#1c1c1c] outline-none transition duration-200 placeholder:text-[#8a8a8a] focus:border-[#0047ab] focus:bg-white"
							/>
							<div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-[#8a8a8a]">
								<svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current stroke-2">
									<path d="M4 6h16v12H4z" />
									<path d="m4 8 8 5 8-5" />
								</svg>
							</div>
						</div>
					</div>

					<div className="space-y-2">
						<label htmlFor="password" className="text-sm font-semibold text-[#1c1c1c]">
							Contraseña
						</label>
						<div className="relative">
							<input
								id="password"
								name="password"
								type="password"
								autoComplete="current-password"
								placeholder="••••••••••••"
								required
								value={password}
								onChange={(event) => setPassword(event.target.value)}
								className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 pr-12 text-sm text-[#1c1c1c] outline-none transition duration-200 placeholder:text-[#8a8a8a] focus:border-[#0047ab] focus:bg-white"
							/>
							<LockKeyhole className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8a8a]" />
						</div>
					</div>

					<div className="grid gap-3 sm:grid-cols-2">
						<button
							type="button"
							onClick={() => void handlePasskeySignIn()}
							disabled={action !== null || !passkeySupported}
							className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#d3d3d3] bg-white px-5 text-sm font-semibold text-[#1c1c1c] transition duration-200 hover:border-[#0047ab] hover:text-[#0047ab] disabled:cursor-not-allowed disabled:opacity-60"
						>
							{action === 'passkey' ? <KeyRound className="h-4 w-4 animate-pulse" /> : <KeyRound className="h-4 w-4" />}
							Entrar con passkey
						</button>
						<button
							type="submit"
							disabled={action !== null}
							className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#0047ab] px-5 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(0,71,171,0.24)] transition duration-200 hover:bg-[#191970] hover:shadow-[0_14px_28px_rgba(0,71,171,0.28)] focus:outline-none focus:ring-2 focus:ring-[#0047ab]/30 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
						>
							{action === 'password' ? 'Validando...' : 'Entrar al panel'}
							<ArrowRight className="h-4 w-4" />
						</button>
					</div>
				</form>

				<div className="mt-6 rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 py-3 text-xs leading-5 text-[#4a4a4a]">
					Solo el personal autorizado puede acceder. Si olvidaste tus credenciales o no tienes una passkey registrada, contacta al equipo de soporte interno.
				</div>

				<div className="mt-4 text-center text-sm text-[#4a4a4a]">
					¿Necesitas una cuenta de cliente?{' '}
					<Link href="/register" className="font-semibold text-[#0047AB] transition hover:text-[#191970]">
						Crear cuenta
					</Link>
				</div>
			</div>
		</section>
	)
}