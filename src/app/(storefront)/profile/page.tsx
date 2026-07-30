import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, Eye, Heart, LockKeyhole, LogOut, Mail, MapPin, PencilLine, Shield, Trash2, UserRound } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])

type ProfilePageProps = {
	searchParams: Promise<{
		message?: string | string[]
		error?: string | string[]
	}>
}

export default async function ProfilePage({ searchParams }: ProfilePageProps) {
	const resolvedSearchParams = await searchParams
	const message = Array.isArray(resolvedSearchParams.message) ? resolvedSearchParams.message[0] : resolvedSearchParams.message
	const error = Array.isArray(resolvedSearchParams.error) ? resolvedSearchParams.error[0] : resolvedSearchParams.error
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		return (
			<section className="mx-auto w-full max-w-7xl px-5 py-8">
				<div className="rounded-[28px] border border-white/70 bg-white/92 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur sm:p-8">
					<div className="max-w-2xl space-y-3">
						<p className="inline-flex items-center gap-2 rounded-full bg-(--primary-light) px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-(--primary)">
							<UserRound className="h-3.5 w-3.5" />
							Perfil
						</p>
						<h1 style={{ fontFamily: 'var(--font-display)' }} className="text-3xl font-black tracking-[-0.04em] text-[#111827] sm:text-4xl">
							Inicia sesión para ver tu perfil
						</h1>
						<p className="max-w-2xl text-sm leading-6 text-[#4a4a4a] sm:text-base">
							Aquí podrás ver tu información de cuenta, dirección de envío y acceso directo a favoritos.
						</p>
					</div>

					<div className="mt-8 flex flex-col gap-3 sm:flex-row">
						<Link href="/login" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-(--primary) px-5 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark)">
							Iniciar sesión
							<ArrowRight className="h-4 w-4" />
						</Link>
						<Link href="/register" className="inline-flex h-11 items-center justify-center rounded-2xl border border-[#d3d3d3] bg-white px-5 text-sm font-semibold text-[#4a4a4a] transition duration-200 hover:border-[#0047ab] hover:text-[#0047ab]">
							Registro
						</Link>
					</div>
				</div>
			</section>
		)
	}

	const { data: adminProfile } = await supabase
		.from('admin_profile')
		.select('role')
		.eq('id', user.id)
		.maybeSingle()

	if (adminProfile && ADMIN_ROLES.has(adminProfile.role)) {
		redirect('/admin')
	}

	const { data: customerProfile } = await supabase
		.from('customer_profile')
		.select('full_name, dni, phone_number, shipping_address, created_at')
		.eq('id', user.id)
		.maybeSingle()
	const metadataFullName = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : null
	const metadataDni = typeof user.user_metadata?.dni === 'string' ? user.user_metadata.dni : null
	const metadataPhoneNumber = typeof user.user_metadata?.phone_number === 'string' ? user.user_metadata.phone_number : null
	const metadataShippingAddress = typeof user.user_metadata?.shipping_address === 'string' ? user.user_metadata.shipping_address : null

	if (!customerProfile && metadataFullName && metadataDni) {
		await supabase.from('customer_profile').insert({
			id: user.id,
			full_name: metadataFullName,
			dni: metadataDni,
			phone_number: metadataPhoneNumber,
			shipping_address: metadataShippingAddress,
		})
	}

	const profileData = customerProfile ?? (metadataFullName && metadataDni ? {
		full_name: metadataFullName,
		dni: metadataDni,
		phone_number: metadataPhoneNumber,
		shipping_address: metadataShippingAddress,
		created_at: null,
		id: user.id,
	} : null)
	const customerDni = profileData?.dni ?? null

	const signOut = async () => {
		'use server'

		const supabase = await createClient()
		await supabase.auth.signOut()
		redirect('/login')
	}

	return (
		<section className="mx-auto w-full max-w-7xl px-5 py-8">
			<div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
				<div className="rounded-[28px] border border-white/70 bg-white/92 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur sm:p-8">
					{message || error ? (
						<div className={`mb-6 rounded-2xl border px-4 py-3 text-sm font-medium ${error ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
							{error ?? message}
						</div>
					) : null}
					<p className="inline-flex items-center gap-2 rounded-full bg-(--primary-light) px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-(--primary)">
						<Shield className="h-3.5 w-3.5" />
						Mi perfil
					</p>
					<h1 style={{ fontFamily: 'var(--font-display)' }} className="mt-3 text-3xl font-black tracking-[-0.04em] text-[#111827] sm:text-4xl">
						Hola{profileData?.full_name ? `, ${profileData.full_name.split(' ')[0]}` : ''}
					</h1>
					<p className="mt-3 max-w-2xl text-sm leading-6 text-[#4a4a4a] sm:text-base">
						Esta es tu cuenta de cliente. Aquí puedes revisar tus datos y volver a tus favoritos.
					</p>

					<div className="mt-8 grid gap-4 sm:grid-cols-2">
						<div className="rounded-3xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
							<p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8a8a8a]">Correo</p>
							<div className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#111827]">
								<Mail className="h-4 w-4 text-[#0047ab]" />
								<span>{user.email ?? 'Sin correo'}</span>
							</div>
						</div>
						<div className="rounded-3xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
							<p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8a8a8a]">Cliente</p>
							<div className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#111827]">
								<UserRound className="h-4 w-4 text-[#0047ab]" />
								<span>{profileData?.full_name ?? 'Perfil pendiente'}</span>
							</div>
						</div>
						<div className="rounded-3xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
							<p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8a8a8a]">DNI / RIF</p>
							<p className="mt-2 text-sm font-semibold text-[#111827]">{customerDni ?? 'No registrado'}</p>
						</div>
						<div className="rounded-3xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
							<p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8a8a8a]">Dirección</p>
							<div className="mt-2 flex items-start gap-2 text-sm font-semibold text-[#111827]">
								<MapPin className="mt-0.5 h-4 w-4 text-[#0047ab]" />
								<span>{profileData?.shipping_address ?? 'Sin dirección guardada'}</span>
							</div>
						</div>
					</div>

					<div className="mt-8 flex flex-col gap-3 sm:flex-row">
						<Link href="/orders" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-(--primary) px-5 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark)">
							<Eye className="h-4 w-4" />
							Mis pedidos
						</Link>
						<Link href="/favorites" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-(--primary) px-5 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark)">
							<Heart className="h-4 w-4" />
							Ver favoritos
						</Link>
						<form action={signOut}>
							<button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-[#d3d3d3] bg-white px-5 text-sm font-semibold text-[#4a4a4a] transition duration-200 hover:border-[#0047ab] hover:text-[#0047ab]">
								<LogOut className="h-4 w-4" />
								Cerrar sesión
							</button>
						</form>
					</div>

					<div className="mt-8 rounded-3xl border border-[#e5e7eb] bg-[#f8fafc] p-4 sm:p-5">
						<p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8a8a8a]">Gestionar cuenta</p>
						<div className="mt-3 grid gap-3 sm:grid-cols-3">
							<Link href="/profile/edit" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition duration-200 hover:border-[#0047ab] hover:text-[#0047ab]">
								<PencilLine className="h-4 w-4" />
								Actualizar datos
							</Link>
							<Link href="/profile/password" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition duration-200 hover:border-[#0047ab] hover:text-[#0047ab]">
								<LockKeyhole className="h-4 w-4" />
								Cambiar contraseña
							</Link>
							<Link href="/profile/delete" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-[#fda4af] bg-white px-4 text-sm font-semibold text-[#be123c] transition duration-200 hover:border-[#be123c] hover:bg-[#fff1f2]">
								<Trash2 className="h-4 w-4" />
								Eliminar cuenta
							</Link>
						</div>
					</div>
				</div>

				<div className="rounded-[28px] border border-white/70 bg-[#0047ab] p-6 text-white shadow-[0_24px_80px_rgba(0,71,171,0.24)] sm:p-8">
					<p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-white/80">
						<Heart className="h-3.5 w-3.5" />
						Atajos
					</p>
					<h2 style={{ fontFamily: 'var(--font-display)' }} className="mt-3 text-2xl font-black tracking-[-0.04em]">
						Tus accesos rápidos
					</h2>
					<p className="mt-3 text-sm leading-6 text-white/78">
						Guarda productos, vuelve a verlos desde favoritos y sigue navegando por el catálogo.
					</p>

					<div className="mt-6 grid gap-3 sm:grid-cols-2">
						<Link href="/orders" className="rounded-2xl border border-white/12 bg-white/8 p-4 transition duration-200 hover:bg-white/14">
							<p className="text-sm font-semibold text-white">Mis Pedidos</p>
							<p className="mt-1 text-xs leading-5 text-white/75">Revisa el estado de tus compras.</p>
						</Link>
						<Link href="/favorites" className="rounded-2xl border border-white/12 bg-white/8 p-4 transition duration-200 hover:bg-white/14">
							<p className="text-sm font-semibold text-white">Favoritos</p>
							<p className="mt-1 text-xs leading-5 text-white/75">Revisa los productos que guardaste.</p>
						</Link>
						<Link href="/listing" className="rounded-2xl border border-white/12 bg-white/8 p-4 transition duration-200 hover:bg-white/14">
							<p className="text-sm font-semibold text-white">Catálogo</p>
							<p className="mt-1 text-xs leading-5 text-white/75">Sigue explorando la tienda.</p>
						</Link>
						<Link href="/cart" className="rounded-2xl border border-white/12 bg-white/8 p-4 transition duration-200 hover:bg-white/14">
							<p className="text-sm font-semibold text-white">Carrito</p>
							<p className="mt-1 text-xs leading-5 text-white/75">Continúa con tus compras actuales.</p>
						</Link>
					</div>
				</div>
			</div>
		</section>
	)
}