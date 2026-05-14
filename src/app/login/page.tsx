import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, LockKeyhole, Shield, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])

type LoginPageProps = {
	searchParams: Promise<{
		message?: string | string[]
	}>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
	const resolvedSearchParams = await searchParams
	const message = Array.isArray(resolvedSearchParams.message)
		? resolvedSearchParams.message[0]
		: resolvedSearchParams.message

	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (user) {
		const { data: adminProfile } = await supabase
			.from('admin_profile')
			.select('role')
			.eq('id', user.id)
			.maybeSingle()

		if (adminProfile && ADMIN_ROLES.has(adminProfile.role)) {
			redirect('/admin')
		}

		redirect('/')
	}

	const signIn = async (formData: FormData) => {
		'use server'
		const email = formData.get('email') as string
		const password = formData.get('password') as string
		const supabase = await createClient() // Importado de '@/lib/supabase/server'

		const { data, error } = await supabase.auth.signInWithPassword({ email, password })

		if (error) {
			return redirect('/login?message=No se pudo iniciar sesión. Verifica tus credenciales.')
		}

		const userId = data.user?.id
		if (!userId) {
			return redirect('/login?message=No se pudo iniciar sesión. Inténtalo de nuevo.')
		}

		const { data: adminProfile } = await supabase
			.from('admin_profile')
			.select('role')
			.eq('id', userId)
			.maybeSingle()

		if (adminProfile && ADMIN_ROLES.has(adminProfile.role)) {
			return redirect('/admin')
		}

		return redirect('/')
	}

	return (
		<main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(0,71,171,0.16),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(135,206,235,0.2),transparent_30%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] px-4 py-6 text-[#1c1c1c] sm:px-6 lg:px-8">
			<div className="absolute inset-x-0 top-0 h-24 bg-[linear-gradient(90deg,rgba(0,71,171,0.08),rgba(0,71,171,0))]" />
			<div className="relative mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-6xl flex-col justify-center lg:flex-row lg:items-stretch lg:gap-8">
				<section className="relative hidden overflow-hidden rounded-4xl border border-white/60 bg-[#0047ab] p-8 text-white shadow-[0_30px_80px_rgba(0,71,171,0.24)] lg:flex lg:w-[46%] lg:flex-col lg:justify-between">
					<div className="absolute -right-16 top-8 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
					<div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-[#87ceeb]/20 blur-3xl" />

					<div className="relative space-y-6">
						<Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-white/85 transition hover:text-white">
							<Shield className="h-4 w-4" />
							Stax Store Admin
						</Link>

						<div>
							<p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-white/80">
								<Sparkles className="h-3.5 w-3.5" />
								Acceso privado
							</p>
							<h1 style={{ fontFamily: 'var(--font-display)' }} className="max-w-md text-3xl font-black leading-none tracking-[-0.04em] lg:text-5xl">
								Controla el catálogo desde un panel limpio y seguro.
							</h1>
							<p className="mt-5 max-w-md text-sm leading-6 text-white/78 sm:text-base">
								Ingresa solo con credenciales de administrador para gestionar productos, pedidos y configuración interna de Stax Store.
							</p>
						</div>
					</div>

					<div className="relative grid gap-3 sm:grid-cols-2">
						<div className="rounded-2xl border border-white/12 bg-white/8 p-4 backdrop-blur">
							<p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">Seguridad</p>
							<p className="mt-2 text-sm leading-6 text-white/86">Sesión administrada con Supabase Auth y redirección directa al panel.</p>
						</div>
						<div className="rounded-2xl border border-white/12 bg-white/8 p-4 backdrop-blur">
							<p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">Experiencia</p>
							<p className="mt-2 text-sm leading-6 text-white/86">Interfaz minimalista, responsiva y lista para operar desde cualquier pantalla.</p>
						</div>
					</div>
				</section>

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
								Usa tus credenciales para acceder al panel de administración.
							</p>
						</div>

						{message ? (
							<div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
								{message}
							</div>
						) : null}

						<form action={signIn} className="mt-6 space-y-5">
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
										className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 pr-12 text-sm text-[#1c1c1c] outline-none transition duration-200 placeholder:text-[#8a8a8a] focus:border-[#0047ab] focus:bg-white"
									/>
									<LockKeyhole className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8a8a]" />
								</div>
							</div>

							<button
								type="submit"
								className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0047ab] px-5 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(0,71,171,0.24)] transition duration-200 hover:bg-[#191970] hover:shadow-[0_14px_28px_rgba(0,71,171,0.28)] focus:outline-none focus:ring-2 focus:ring-[#0047ab]/30 focus:ring-offset-2"
							>
								Entrar al panel
								<ArrowRight className="h-4 w-4" />
							</button>
						</form>

						<div className="mt-6 rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 py-3 text-xs leading-5 text-[#4a4a4a]">
							Solo el personal autorizado puede acceder. Si olvidaste tus credenciales, contacta al equipo de soporte interno.
						</div>

						<div className="mt-4 text-center text-sm text-[#4a4a4a]">
							¿No tienes cuenta?{' '}
							<Link href="/register" className="font-semibold text-[#0047AB] transition hover:text-[#191970]">
								Crear cuenta
							</Link>
						</div>
					</div>
				</section>
			</div>
		</main>
	)
}
