import { Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Sparkles, Rocket } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { checkSuperadminExists } from '@/actions/setup'
import AdminLoginCard from '@/components/auth/AdminLoginCard'
import CreateSuperadminForm from '@/components/auth/CreateSuperadminForm'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])

type LoginPageProps = {
	searchParams: Promise<{
		message?: string | string[]
	}>
}

function LoginFallback() {
	return (
		<main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(0,71,171,0.16),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(135,206,235,0.2),transparent_30%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] px-4 py-6 text-[#1c1c1c] sm:px-6 lg:px-8">
			<div className="relative mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-6xl items-center justify-center">
				<div className="h-10 w-10 animate-spin rounded-full border-2 border-[#0047AB] border-t-transparent" />
			</div>
		</main>
	)
}

async function LoginContent({ searchParams }: LoginPageProps) {
	const resolvedSearchParams = await searchParams
	const message = Array.isArray(resolvedSearchParams.message)
		? resolvedSearchParams.message[0]
		: resolvedSearchParams.message

	const supabase = await createClient()
	const [
		{
			data: { user },
		},
		hasSuperadmin,
	] = await Promise.all([
		supabase.auth.getUser(),
		checkSuperadminExists(),
	])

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

	if (!hasSuperadmin) {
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
									<Rocket className="h-3.5 w-3.5" />
									Primer acceso
								</p>
								<h1 style={{ fontFamily: 'var(--font-display)' }} className="max-w-md text-3xl font-black leading-none tracking-[-0.04em] lg:text-5xl">
									Configura tu tienda en segundos.
								</h1>
								<p className="mt-5 max-w-md text-sm leading-6 text-white/78 sm:text-base">
									Crea la cuenta de superadministrador para empezar a gestionar productos, pedidos y la configuración de Shop Stax.
								</p>
							</div>
						</div>

						<div className="relative grid gap-3 sm:grid-cols-2">
							<div className="rounded-2xl border border-white/12 bg-white/8 p-4 backdrop-blur">
								<p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">Control total</p>
								<p className="mt-2 text-sm leading-6 text-white/86">Esta cuenta tendrá acceso completo al panel de administración y gestión de usuarios.</p>
							</div>
							<div className="rounded-2xl border border-white/12 bg-white/8 p-4 backdrop-blur">
								<p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">Un solo paso</p>
								<p className="mt-2 text-sm leading-6 text-white/86">Solo necesitas un correo y contraseña. Luego podrás crear más administradores.</p>
							</div>
						</div>
					</section>

					<CreateSuperadminForm initialMessage={message} />
				</div>
			</main>
		)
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
								Acceso privado
							</p>
							<h1 style={{ fontFamily: 'var(--font-display)' }} className="max-w-md text-3xl font-black leading-none tracking-[-0.04em] lg:text-5xl">
								Controla el catálogo desde un panel limpio y seguro.
							</h1>
							<p className="mt-5 max-w-md text-sm leading-6 text-white/78 sm:text-base">
								Ingresa con tu contraseña o con una passkey registrada para gestionar productos, pedidos y configuración interna de Shop Stax.
							</p>
						</div>
					</div>

					<div className="relative grid gap-3 sm:grid-cols-2">
						<div className="rounded-2xl border border-white/12 bg-white/8 p-4 backdrop-blur">
							<p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">Seguridad</p>
							<p className="mt-2 text-sm leading-6 text-white/86">Sesión administrada con Supabase Auth y redirección directa al panel.</p>
						</div>
						<div className="rounded-2xl border border-white/12 bg-white/8 p-4 backdrop-blur">
							<p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">Passkeys</p>
							<p className="mt-2 text-sm leading-6 text-white/86">Acceso sin contraseña con WebAuthn para cuentas administrativas.</p>
						</div>
					</div>
				</section>

				<AdminLoginCard initialMessage={message} />
			</div>
		</main>
	)
}

export default function LoginPage({ searchParams }: LoginPageProps) {
	return (
		<Suspense fallback={<LoginFallback />}>
			<LoginContent searchParams={searchParams} />
		</Suspense>
	)
}