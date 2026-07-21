import { Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, LockKeyhole, Sparkles, UserRound } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getSiteSettings } from '@/actions/app-settings'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])

type RegisterPageProps = {
	searchParams: Promise<{
		message?: string | string[]
	}>
}

function RegisterFallback() {
	return (
		<main className="relative min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top_left,rgba(0,71,171,0.08),transparent_34%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] px-4 py-6">
			<div className="h-10 w-10 animate-spin rounded-full border-2 border-[#0047AB] border-t-transparent" />
		</main>
	)
}

async function RegisterContent({ searchParams }: RegisterPageProps) {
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

	const settings = await getSiteSettings()

	if (settings?.registration_open === false) {
		return (
			<main className="relative min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top_left,rgba(0,71,171,0.08),transparent_34%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] px-4 py-6">
				<div className="max-w-xl w-full rounded-2xl border border-[#e5e7eb] bg-white p-8 text-center">
					<h1 style={{ fontFamily: 'var(--font-display)' }} className="text-2xl font-black text-[#111827]">Registro temporalmente desactivado</h1>
					<p className="mt-4 text-sm text-slate-600">Actualmente no estamos aceptando nuevas cuentas. Si necesitas acceso, contacta al administrador.</p>
					<div className="mt-6">
						<Link href="/" className="inline-flex items-center gap-2 rounded-2xl bg-(--primary) px-4 py-2 text-sm font-semibold text-white">Volver al inicio</Link>
					</div>
				</div>
			</main>
		)
	}

	const signUp = async (formData: FormData) => {
		'use server'

		const email = String(formData.get('email') ?? '').trim()
		const password = String(formData.get('password') ?? '')
		const fullName = String(formData.get('full_name') ?? '').trim()
		const dni = String(formData.get('dni') ?? '').trim()
		const phoneNumber = String(formData.get('phone_number') ?? '').trim()
		const shippingAddress = String(formData.get('shipping_address') ?? '').trim()

		if (!email || !password || !fullName || !dni) {
			return redirect('/register?message=Completa los campos obligatorios')
		}

		const authClient = await createClient()
		const { data, error } = await authClient.auth.signUp({
			email,
			password,
			options: {
				data: {
					full_name: fullName,
					dni,
					phone_number: phoneNumber || null,
					shipping_address: shippingAddress || null,
				},
			},
		})

		if (error) {
			return redirect(`/register?message=${encodeURIComponent(error.message)}`)
		}

		const userId = data.user?.id
		if (!userId) {
			return redirect('/register?message=No se pudo crear el usuario')
		}

		if (data.session) {
			const { error: profileError } = await authClient.from('customer_profile').insert({
				id: userId,
				dni,
				full_name: fullName,
				phone_number: phoneNumber || null,
				shipping_address: shippingAddress || null,
			})

			if (profileError) {
				return redirect(`/register?message=${encodeURIComponent('Cuenta creada, pero el perfil se sincronizará al iniciar sesión')}`)
			}
		}

		if (data.session) {
			return redirect('/')
		}

		return redirect('/login?message=Cuenta creada. Revisa tu correo para activarla')
	}

	return (
		<main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(0,71,171,0.16),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(135,206,235,0.2),transparent_30%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] px-4 py-6 text-[#1c1c1c] sm:px-6 lg:px-8">
			<div className="absolute inset-x-0 top-0 h-24 bg-[linear-gradient(90deg,rgba(0,71,171,0.08),rgba(0,71,171,0))]" />
			<div className="relative mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-6xl flex-col justify-center lg:flex-row lg:items-stretch lg:gap-8">
				<section className="relative hidden overflow-hidden rounded-4xl border border-white/60 bg-[#0047ab] p-8 text-white shadow-[0_30px_80px_rgba(0,71,171,0.24)] lg:flex lg:w-[46%] lg:flex-col lg:justify-between">
					<div className="absolute -right-16 top-8 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
					<div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-[#87ceeb]/20 blur-3xl" />

					<div className="relative space-y-6">
						<Link href="/" className="inline-block transition hover:opacity-90">
							<Image
								src="/logo.png"
								alt="Stax"
								width={120}
								height={36}
								className="h-9 w-auto brightness-0 invert"
							/>
						</Link>

						<div>
							<p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-white/80">
								<Sparkles className="h-3.5 w-3.5" />
								Cuenta de cliente
							</p>
							<h1 style={{ fontFamily: 'var(--font-display)' }} className="max-w-md text-3xl font-black leading-none tracking-[-0.04em] lg:text-5xl">
								Crea tu perfil para comprar más rápido y seguir tus pedidos.
							</h1>
							<p className="mt-5 max-w-md text-sm leading-6 text-white/78 sm:text-base">
								Registra tu cuenta de cliente, guarda tus datos de envío y usa el mismo acceso en todo Shop Stax.
							</p>
						</div>
					</div>

					<div className="relative grid gap-3 sm:grid-cols-2">
						<div className="rounded-2xl border border-white/12 bg-white/8 p-4 backdrop-blur">
							<p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">Perfil</p>
							<p className="mt-2 text-sm leading-6 text-white/86">Customer profile conectado a tu usuario de Supabase Auth.</p>
						</div>
						<div className="rounded-2xl border border-white/12 bg-white/8 p-4 backdrop-blur">
							<p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">Acceso</p>
							<p className="mt-2 text-sm leading-6 text-white/86">Tus datos quedan listos para compras, envíos y seguimiento.</p>
						</div>
					</div>
				</section>

				<section className="flex w-full items-center justify-center lg:w-[54%]">
					<div className="stx-hover-lift w-full max-w-md rounded-[28px] border border-white/70 bg-white/92 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur sm:p-8">
						<div className="mb-8 lg:hidden">
							<Link href="/" style={{ fontFamily: 'var(--font-display)' }} className="inline-flex items-center gap-2 text-2xl font-black tracking-[-0.04em] text-[#0047AB]">
								Stax<span className="text-[#1c1c1c]">Store</span>
							</Link>
							<p className="mt-3 text-sm leading-6 text-[#4a4a4a]">Crea tu cuenta de cliente.</p>
						</div>

						<div className="hidden lg:block">
							<p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#0047AB]">Registro</p>
							<h2 style={{ fontFamily: 'var(--font-display)' }} className="mt-3 text-3xl font-black tracking-[-0.04em] text-[#1c1c1c]">
								Crear cuenta
							</h2>
							<p className="mt-3 text-sm leading-6 text-[#4a4a4a]">
								Completa tus datos para crear tu perfil de cliente.
							</p>
						</div>

						{message ? (
							<div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
								{message}
							</div>
						) : null}

						<form action={signUp} className="mt-6 space-y-5">
							<div className="space-y-2">
								<label htmlFor="full_name" className="text-sm font-semibold text-[#1c1c1c]">
									Nombre completo
								</label>
								<div className="relative">
									<input
										id="full_name"
										name="full_name"
										type="text"
										autoComplete="name"
										placeholder="Tu nombre y apellido"
										required
										className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 pr-12 text-sm text-[#1c1c1c] outline-none transition duration-200 placeholder:text-[#8a8a8a] focus:border-[#0047ab] focus:bg-white"
									/>
									<UserRound className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8a8a]" />
								</div>
							</div>

							<div className="space-y-2">
								<label htmlFor="dni" className="text-sm font-semibold text-[#1c1c1c]">
									DNI / RIF
								</label>
								<input
									id="dni"
									name="dni"
									type="text"
									autoComplete="off"
									placeholder="V-12345678"
									required
									className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1c1c1c] outline-none transition duration-200 placeholder:text-[#8a8a8a] focus:border-[#0047ab] focus:bg-white"
								/>
							</div>

							<div className="space-y-2">
								<label htmlFor="email" className="text-sm font-semibold text-[#1c1c1c]">
									Correo electrónico
								</label>
								<input
									id="email"
									name="email"
									type="email"
									autoComplete="email"
									placeholder="tu@correo.com"
									required
									className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1c1c1c] outline-none transition duration-200 placeholder:text-[#8a8a8a] focus:border-[#0047ab] focus:bg-white"
								/>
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
										autoComplete="new-password"
										placeholder="Mínimo 6 caracteres"
										required
										className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 pr-12 text-sm text-[#1c1c1c] outline-none transition duration-200 placeholder:text-[#8a8a8a] focus:border-[#0047ab] focus:bg-white"
									/>
									<LockKeyhole className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8a8a]" />
								</div>
							</div>

							<div className="space-y-2">
								<label htmlFor="phone_number" className="text-sm font-semibold text-[#1c1c1c]">
									Teléfono
								</label>
								<input
									id="phone_number"
									name="phone_number"
									type="tel"
									autoComplete="tel"
									placeholder="0412 000 0000"
									className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1c1c1c] outline-none transition duration-200 placeholder:text-[#8a8a8a] focus:border-[#0047ab] focus:bg-white"
								/>
							</div>

							<div className="space-y-2">
								<label htmlFor="shipping_address" className="text-sm font-semibold text-[#1c1c1c]">
									Dirección de envío
								</label>
								<textarea
									id="shipping_address"
									name="shipping_address"
									rows={3}
									placeholder="Av. principal, edificio, apartamento"
									className="w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 py-3 text-sm text-[#1c1c1c] outline-none transition duration-200 placeholder:text-[#8a8a8a] focus:border-[#0047ab] focus:bg-white"
								/>
							</div>

							<button
								type="submit"
								className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0047ab] px-5 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(0,71,171,0.24)] transition duration-200 hover:bg-[#191970] hover:shadow-[0_14px_28px_rgba(0,71,171,0.28)] focus:outline-none focus:ring-2 focus:ring-[#0047ab]/30 focus:ring-offset-2"
							>
								Crear cuenta
								<ArrowRight className="h-4 w-4" />
							</button>
						</form>

						<div className="mt-6 rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 py-3 text-xs leading-5 text-[#4a4a4a]">
							Al crear la cuenta, se genera automáticamente tu perfil de cliente para compras y seguimiento.
						</div>

						<div className="mt-4 text-center text-sm text-[#4a4a4a]">
							¿Ya tienes cuenta?{' '}
							<Link href="/login" className="font-semibold text-[#0047AB] transition hover:text-[#191970]">
								Iniciar sesión
							</Link>
						</div>
					</div>
				</section>
			</div>
		</main>
	)
}

export default function RegisterPage({ searchParams }: RegisterPageProps) {
	return (
		<Suspense fallback={<RegisterFallback />}>
			<RegisterContent searchParams={searchParams} />
		</Suspense>
	)
}