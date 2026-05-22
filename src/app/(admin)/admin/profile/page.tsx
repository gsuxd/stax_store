import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, KeyRound, LockKeyhole, Mail, MapPin, PencilLine, Shield, UserRound } from 'lucide-react'
import AdminHeader from '@/components/ui/AdminHeader'
import PasskeyManager from '@/components/admin/PasskeyManager'
import { createClient } from '@/lib/supabase/server'
import { updateAdminPassword, updateAdminProfile } from '@/actions/admin-profile'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])

type SearchParams = Promise<{
	message?: string | string[]
	error?: string | string[]
}>

function getFirst(value?: string | string[]) {
	return Array.isArray(value) ? value[0] : value
}

export default async function AdminProfilePage({ searchParams }: { searchParams: SearchParams }) {
	const resolvedSearchParams = await searchParams
	const message = getFirst(resolvedSearchParams.message)
	const error = getFirst(resolvedSearchParams.error)
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		redirect('/login')
	}

	const { data: adminProfile } = await supabase
		.from('admin_profile')
		.select('role')
		.eq('id', user.id)
		.maybeSingle()

	if (!adminProfile || !ADMIN_ROLES.has(adminProfile.role)) {
		redirect('/admin')
	}

	const metadata = user.user_metadata as Record<string, unknown> | undefined
	const fullName = typeof metadata?.full_name === 'string' ? metadata.full_name : ''
	const dni = typeof metadata?.dni === 'string' ? metadata.dni : ''
	const phoneNumber = typeof metadata?.phone_number === 'string' ? metadata.phone_number : ''
	const shippingAddress = typeof metadata?.shipping_address === 'string' ? metadata.shipping_address : ''
	const roleLabel = adminProfile.role === 'superadmin' ? 'Superadmin' : 'Admin'

	return (
		<div className="space-y-8 p-6 lg:space-y-10 lg:p-8">
			<section className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)] lg:p-8">
				<AdminHeader
					title="Mi perfil"
					section="Cuenta"
					description="Actualiza tus datos de acceso y la información básica asociada a tu cuenta de administrador."
					actionButton={
						<Link href="/admin" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition duration-200 hover:border-[#0047ab] hover:text-[#0047ab]">
							<ArrowRight className="h-4 w-4" />
							Volver al panel
						</Link>
					}
				/>

				{message || error ? (
					<div className={`mt-6 rounded-2xl border px-4 py-3 text-sm font-medium ${error ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
						{error ?? message}
					</div>
				) : null}

				<div className="mt-6 space-y-4">
					<div className="rounded-3xl border border-[#e5e7eb] bg-[#f8fafc] p-5">
						<div className="flex items-start justify-between gap-4">
							<div>
								<p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#0047ab] shadow-sm">
									<Shield className="h-3.5 w-3.5" />
									Acceso activo
								</p>
								<h2 style={{ fontFamily: 'var(--font-display)' }} className="mt-3 text-2xl font-black tracking-[-0.04em] text-[#111827]">
									{fullName ? fullName.split(' ')[0] : 'Administrador'}
								</h2>
								<p className="mt-2 text-sm leading-6 text-[#6b7280]">
									{roleLabel} autenticado con {user.email ?? 'correo no disponible'}.
								</p>
							</div>
							<div className="rounded-2xl border border-[#d1d5db] bg-white px-3 py-2 text-right">
								<p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Miembro desde</p>
								<p className="mt-1 text-sm font-semibold text-[#111827]">
									{new Intl.DateTimeFormat('es-VE', { dateStyle: 'medium' }).format(new Date(user.created_at))}
								</p>
							</div>
						</div>

						<div className="mt-6 grid gap-3 sm:grid-cols-2">
							<div className="rounded-2xl border border-[#e5e7eb] bg-white p-4">
								<p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Correo</p>
								<div className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#111827]">
									<Mail className="h-4 w-4 text-[#0047ab]" />
									<span>{user.email ?? 'Sin correo'}</span>
								</div>
							</div>
							<div className="rounded-2xl border border-[#e5e7eb] bg-white p-4">
								<p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Rol</p>
								<div className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#111827]">
									<UserRound className="h-4 w-4 text-[#0047ab]" />
									<span>{roleLabel}</span>
								</div>
							</div>
							<div className="rounded-2xl border border-[#e5e7eb] bg-white p-4">
								<p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">DNI / RIF</p>
								<p className="mt-2 text-sm font-semibold text-[#111827]">{dni || 'No registrado'}</p>
							</div>
							<div className="rounded-2xl border border-[#e5e7eb] bg-white p-4">
								<p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Teléfono</p>
								<p className="mt-2 text-sm font-semibold text-[#111827]">{phoneNumber || 'Sin número'}</p>
							</div>
						</div>
						<div className="mt-4 rounded-2xl border border-[#e5e7eb] bg-white p-4">
							<p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Dirección</p>
							<div className="mt-2 flex items-start gap-2 text-sm font-semibold text-[#111827]">
								<MapPin className="mt-0.5 h-4 w-4 text-[#0047ab]" />
								<span>{shippingAddress || 'Sin dirección guardada'}</span>
							</div>
						</div>
					</div>

					<div className="space-y-4">
						<section className="rounded-3xl border border-[#e5e7eb] bg-[#f8fafc] p-5">
							<div className="flex items-center gap-2">
								<PencilLine className="h-4 w-4 text-[#0047ab]" />
								<h3 className="text-lg font-semibold text-[#111827]">Actualizar datos</h3>
							</div>
							<p className="mt-2 text-sm leading-6 text-[#6b7280]">
								Estos datos se guardan en tu sesión de Supabase y se usan en todo el panel.
							</p>

							<form action={updateAdminProfile} className="mt-5 grid gap-4">
								<label className="grid gap-2">
									<span className="text-sm font-semibold text-[#111827]">Nombre completo</span>
									<input name="full_name" defaultValue={fullName} required className="h-11 rounded-2xl border border-[#d8dee8] bg-white px-4 text-sm text-[#111827] outline-none focus:border-(--primary)" placeholder="Nombre y apellido" />
								</label>

								<label className="grid gap-2">
									<span className="text-sm font-semibold text-[#111827]">DNI / RIF</span>
									<input name="dni" defaultValue={dni} required className="h-11 rounded-2xl border border-[#d8dee8] bg-white px-4 text-sm text-[#111827] outline-none focus:border-(--primary)" placeholder="Documento" />
								</label>

								<label className="grid gap-2">
									<span className="text-sm font-semibold text-[#111827]">Teléfono</span>
									<input name="phone_number" defaultValue={phoneNumber} className="h-11 rounded-2xl border border-[#d8dee8] bg-white px-4 text-sm text-[#111827] outline-none focus:border-(--primary)" placeholder="Opcional" />
								</label>

								<label className="grid gap-2">
									<span className="text-sm font-semibold text-[#111827]">Dirección</span>
									<textarea name="shipping_address" defaultValue={shippingAddress} className="min-h-24 rounded-2xl border border-[#d8dee8] bg-white px-4 py-3 text-sm text-[#111827] outline-none focus:border-(--primary)" placeholder="Opcional" />
								</label>

								<div className="flex justify-end pt-1">
									<button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-(--primary) px-4 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark)">
										Guardar cambios
										<ArrowRight className="h-4 w-4" />
									</button>
								</div>
							</form>
						</section>

						<section className="rounded-3xl border border-[#e5e7eb] bg-white p-5 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
							<div className="flex items-center gap-2">
								<LockKeyhole className="h-4 w-4 text-[#0047ab]" />
								<h3 className="text-lg font-semibold text-[#111827]">Cambiar contraseña</h3>
							</div>
							<p className="mt-2 text-sm leading-6 text-[#6b7280]">
								Usa una contraseña nueva de al menos 8 caracteres.
							</p>

							<form action={updateAdminPassword} className="mt-5 grid gap-4">
								<label className="grid gap-2">
									<span className="text-sm font-semibold text-[#111827]">Nueva contraseña</span>
									<input name="password" type="password" required minLength={8} autoComplete="new-password" className="h-11 rounded-2xl border border-[#d8dee8] bg-white px-4 text-sm text-[#111827] outline-none focus:border-(--primary)" placeholder="Mínimo 8 caracteres" />
								</label>

								<label className="grid gap-2">
									<span className="text-sm font-semibold text-[#111827]">Confirmar contraseña</span>
									<input name="confirm_password" type="password" required autoComplete="new-password" className="h-11 rounded-2xl border border-[#d8dee8] bg-white px-4 text-sm text-[#111827] outline-none focus:border-(--primary)" placeholder="Repite la nueva contraseña" />
								</label>

								<div className="flex justify-end pt-1">
									<button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition duration-200 hover:border-[#0047ab] hover:text-[#0047ab]">
										<KeyRound className="h-4 w-4" />
										Actualizar contraseña
									</button>
								</div>
							</form>
						</section>

						<PasskeyManager />
					</div>
				</div>
			</section>
		</div>
	)
}