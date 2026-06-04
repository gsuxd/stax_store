'use client'

import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { KeyRound, Loader2, Plus, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { startRegistration, browserSupportsWebAuthn } from '@simplewebauthn/browser'
import { generateRegistrationOptionsAction, verifyRegistrationResponseAction } from '@/actions/passkeys'

type PasskeyItem = {
	id: string
	friendly_name?: string | null
	created_at: string
	last_used_at?: string | null
}

const DATE_FORMATTER = new Intl.DateTimeFormat('es-VE', {
	dateStyle: 'medium',
	timeStyle: 'short',
})

function formatDate(value?: string | null) {
	if (!value) {
		return 'Nunca'
	}

	return DATE_FORMATTER.format(new Date(value))
}

export default function PasskeyManager() {
	const [supabase] = useState(() => createClient())
	const [passkeys, setPasskeys] = useState<PasskeyItem[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)
	const [message, setMessage] = useState<string | null>(null)
	const [actionId, setActionId] = useState<string | null>(null)
	const [supportsWebAuthn, setSupportsWebAuthn] = useState(false)
	const [pendingRegistration, setPendingRegistration] = useState<unknown | null>(null)
	const [passkeyName, setPasskeyName] = useState('')

	const refreshPasskeys = useCallback(async () => {
		setLoading(true)
		setError(null)

		const { data, error: loadError } = await supabase
			.from('passkeys')
			.select('*')
			.order('created_at', { ascending: false})

		if (loadError) {
			setPasskeys([])
			setError(loadError.message)
			setLoading(false)
			return
		}

		setPasskeys(data ?? [])
		setLoading(false)
	}, [supabase])

	useEffect(() => {
		setSupportsWebAuthn(browserSupportsWebAuthn())
		const timeoutId = window.setTimeout(() => {
			void refreshPasskeys()
		}, 0)

		return () => window.clearTimeout(timeoutId)
	}, [refreshPasskeys])

	async function handleRegisterPasskey() {
		setActionId('register')
		setError(null)
		setMessage(null)

		try {
			// 1. Obtener opciones de registro desde el servidor
			const options = await generateRegistrationOptionsAction()

			// 2. Pedir al navegador crear la passkey (con timeout de 60s por bugs nativos del navegador)
			const regResp = await Promise.race([
				startRegistration({ optionsJSON: options }),
				new Promise((_, reject) =>
					setTimeout(
						() => reject(new Error('Tiempo de espera agotado. Si usas el teléfono, asegúrate de tener el Bluetooth activado y la pantalla encendida.')),
						60000
					)
				),
			])

			// 3. Guardar en estado para mostrar el modal de nombre
			setActionId(null) // Quitamos el spinner del botón principal
			setPendingRegistration(regResp)
		} catch (err: unknown) {
			if (err instanceof Error && err.name === 'NotAllowedError') {
				setError('Registro cancelado o bloqueado.')
			} else {
				setError(err instanceof Error ? err.message : 'No se pudo registrar la passkey')
			}
			setActionId(null)
		}
	}

	async function handleConfirmRegistration(customName: string) {
		if (!pendingRegistration) return
		setError(null)
		setMessage(null)
		
		try {
			// 4. Verificar en el servidor y guardarla
			const verification = await verifyRegistrationResponseAction(pendingRegistration, customName)

			if (!verification.ok) {
				throw new Error('La passkey no pudo ser verificada')
			}

			setMessage('Passkey registrada exitosamente.')
			await refreshPasskeys()
		} catch (err: unknown) {
			setError(err instanceof Error ? err.message : 'No se pudo registrar la passkey')
		} finally {
			setPendingRegistration(null)
			setActionId(null)
		}
	}

	async function handleDeletePasskey(passkeyId: string) {
		const confirmed = window.confirm('¿Eliminar esta passkey de tu cuenta?')
		if (!confirmed) {
			return
		}

		setActionId(passkeyId)
		setError(null)
		setMessage(null)

		const { error: deleteError } = await supabase
			.from('passkeys')
			.delete()
			.eq('id', passkeyId)

		if (deleteError) {
			setError(deleteError.message)
			setActionId(null)
			return
		}

		setMessage('Passkey eliminada')
		await refreshPasskeys()
		setActionId(null)
	}

	return (
		<section className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)] lg:p-8">
			<div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
				<div>
					<p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Seguridad</p>
					<h3 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-2xl font-black tracking-[-0.04em] text-[#111827] sm:text-3xl">
						Passkeys de administrador
					</h3>
					<p className="mt-3 max-w-2xl text-sm leading-6 text-[#6b7280]">
						Registra una llave de acceso para iniciar sesión sin contraseña y elimina credenciales antiguas cuando cambies de dispositivo.
					</p>
				</div>

				<button
					type="button"
					onClick={() => void handleRegisterPasskey()}
					disabled={!supportsWebAuthn || actionId !== null}
					className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-(--primary) px-4 text-sm font-semibold text-white transition duration-200 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
				>
					{actionId === 'register' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
					Registrar passkey
				</button>
			</div>

			{!supportsWebAuthn ? (
				<div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
					Este navegador no soporta WebAuthn. Usa un navegador compatible para registrar y usar passkeys.
				</div>
			) : null}

			{message ? (
				<div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
					{message}
				</div>
			) : null}

			{error ? (
				<div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
					{error}
				</div>
			) : null}

			<div className="mt-6">
				{loading ? (
					<div className="flex items-center gap-2 rounded-2xl border border-dashed border-[#d1d5db] bg-[#f8fafc] px-4 py-6 text-sm text-[#6b7280]">
						<Loader2 className="h-4 w-4 animate-spin" />
						Cargando tus passkeys...
					</div>
				) : passkeys.length === 0 ? (
					<div className="rounded-2xl border border-dashed border-[#d1d5db] bg-[#f8fafc] px-4 py-6 text-sm text-[#6b7280]">
						Todavía no hay passkeys registradas. Pulsa el botón de arriba para crear la primera.
					</div>
				) : (
					<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
						{passkeys.map((passkey) => (
							<article key={passkey.id} className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
								<div className="flex items-start justify-between gap-3">
									<div>
										<p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#0047ab] shadow-sm">
											<KeyRound className="h-3.5 w-3.5" />
											Passkey
										</p>
										<h4 className="mt-3 text-lg font-semibold text-[#111827]">
											{passkey.friendly_name ?? 'Passkey sin nombre'}
										</h4>
									</div>
									<button
										type="button"
										onClick={() => void handleDeletePasskey(passkey.id)}
										disabled={actionId === passkey.id}
										className="inline-flex h-9 items-center justify-center rounded-2xl border border-[#fca5a5] bg-white px-3 text-xs font-semibold text-rose-700 transition duration-200 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
									>
										{actionId === passkey.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
										Eliminar
									</button>
								</div>

								<dl className="mt-4 grid gap-3 text-sm text-[#4b5563]">
									<div>
										<dt className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Creada</dt>
										<dd className="mt-1">{formatDate(passkey.created_at)}</dd>
									</div>
									<div>
										<dt className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Último uso</dt>
										<dd className="mt-1">{formatDate(passkey.last_used_at)}</dd>
									</div>
								</dl>
							</article>
						))}
					</div>
				)}
			</div>

			<div className="mt-6 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs leading-5 text-slate-500">
				Las passkeys son gestionadas localmente por el navegador o tu administrador de contraseñas. Para iniciar sesión, solo necesitas pulsar el botón &quot;Entrar con passkey&quot; en la pantalla de acceso.
			</div>

			{pendingRegistration
				? createPortal(
						<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
							<div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
								<h4 className="text-xl font-bold text-[#111827]">¡Passkey creada!</h4>
								<p className="mt-2 text-sm text-[#4b5563]">
									Ingresa un nombre para identificar esta llave (ej. iPhone de Juan, Mac de Trabajo).
								</p>
								<input
									type="text"
									value={passkeyName}
									onChange={(e) => setPasskeyName(e.target.value)}
									placeholder="Passkey personal"
									className="mt-4 h-12 w-full rounded-2xl border border-[#d1d5db] px-4 text-sm text-[#111827] outline-none transition focus:border-(--primary) focus:ring-1 focus:ring-(--primary)"
									autoFocus
									onKeyDown={(e) => {
										if (e.key === 'Enter') void handleConfirmRegistration(passkeyName)
									}}
								/>
								<div className="mt-6 flex justify-end gap-3">
									<button
										onClick={() => {
											setPendingRegistration(null)
											setActionId(null)
										}}
										className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#4b5563] hover:bg-slate-100"
									>
										Cancelar
									</button>
									<button
										onClick={() => void handleConfirmRegistration(passkeyName)}
										className="rounded-xl bg-(--primary) px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-90"
									>
										Guardar Passkey
									</button>
								</div>
							</div>
						</div>,
						document.body,
					)
				: null}
		</section>
	)
}