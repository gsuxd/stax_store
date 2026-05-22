'use client'

import { createContext, useContext, useState, ReactNode, useCallback } from 'react'
import { startAuthentication, browserSupportsWebAuthn } from '@simplewebauthn/browser'
import { KeyRound, Loader2, X } from 'lucide-react'
import { checkL2AuthStatusAction, generateL2AuthenticationOptionsAction, verifyL2AuthenticationResponseAction } from '@/actions/l2-auth'

type L2AuthContextType = {
	requireL2: () => Promise<boolean>
}

const L2AuthContext = createContext<L2AuthContextType | undefined>(undefined)

export function useL2Auth() {
	const context = useContext(L2AuthContext)
	if (!context) {
		throw new Error('useL2Auth debe ser usado dentro de un L2AuthProvider')
	}
	return context
}

export function L2AuthProvider({ children }: { children: ReactNode }) {
	const [isOpen, setIsOpen] = useState(false)
	const [isLoading, setIsLoading] = useState(false)
	const [error, setError] = useState<string | null>(null)
	
	// Guardar la función resolve() de la promesa para poder llamarla cuando el modal termine
	const [resolver, setResolver] = useState<{ resolve: (value: boolean) => void } | null>(null)

	const requireL2 = useCallback(async (): Promise<boolean> => {
		// 1. Revisar si la acción ya está permitida (sudo token activo o no tiene passkeys)
		try {
			const status = await checkL2AuthStatusAction()
			if (!status.requiresL2) {
				return true
			}
		} catch (err) {
			console.error('Error al chequear status L2', err)
			return false // Fallback a false por seguridad
		}

		// Si no soporta WebAuthn pero tiene passkeys requeridos, es un problema
		if (!browserSupportsWebAuthn()) {
			alert('Tu navegador no soporta passkeys. No puedes realizar esta acción crítica de seguridad en este dispositivo.')
			return false
		}

		// 2. Mostrar el modal y esperar resolución
		return new Promise<boolean>((resolve) => {
			setResolver({ resolve })
			setIsOpen(true)
			setError(null)
			setIsLoading(false)
		})
	}, [])

	const handleCancel = () => {
		setIsOpen(false)
		if (resolver) resolver.resolve(false)
		setResolver(null)
	}

	const handleAuthenticate = async () => {
		setIsLoading(true)
		setError(null)

		try {
			// 1. Generar opciones
			const options = await generateL2AuthenticationOptionsAction()

			// 2. Pedir autenticación al navegador
			const authResp = (await Promise.race([
				startAuthentication({ optionsJSON: options }),
				new Promise((_, reject) => setTimeout(() => reject(new Error('Tiempo de espera agotado')), 60000))
			])) as any

			// 3. Verificar en el servidor
			const verification = await verifyL2AuthenticationResponseAction(authResp)

			if (verification.ok) {
				setIsOpen(false)
				if (resolver) resolver.resolve(true)
				setResolver(null)
			} else {
				throw new Error('Verificación fallida')
			}
		} catch (err: any) {
			if (err.name === 'NotAllowedError') {
				setError('Autenticación cancelada.')
			} else {
				setError(err.message ?? 'No se pudo verificar la passkey')
			}
		} finally {
			setIsLoading(false)
		}
	}

	return (
		<L2AuthContext.Provider value={{ requireL2 }}>
			{children}

			{isOpen && (
				<div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#111827]/40 p-4 backdrop-blur-sm">
					<div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
						<div className="flex items-center justify-between border-b border-[#e5e7eb] px-6 py-4">
							<div className="flex items-center gap-2 text-(--primary)">
								<KeyRound className="h-5 w-5" />
								<h3 className="font-bold text-[#111827]">Verificación requerida</h3>
							</div>
							<button
								onClick={handleCancel}
								className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
							>
								<X className="h-5 w-5" />
							</button>
						</div>

						<div className="px-6 py-6">
							<p className="text-sm text-[#4b5563]">
								Estás intentando realizar una acción sensible. Por tu seguridad, verifica tu identidad usando tu passkey para continuar.
							</p>

							{error && (
								<div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
									{error}
								</div>
							)}

							<button
								type="button"
								onClick={() => void handleAuthenticate()}
								disabled={isLoading}
								className="mt-6 flex w-full h-12 items-center justify-center gap-2 rounded-2xl bg-(--primary) font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-70"
							>
								{isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <KeyRound className="h-5 w-5" />}
								{isLoading ? 'Verificando...' : 'Usar Passkey'}
							</button>
						</div>
					</div>
				</div>
			)}
		</L2AuthContext.Provider>
	)
}
