import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AdminNav from '@/components/admin/AdminNav'
import { L2AuthProvider } from '@/components/auth/L2AuthProvider'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])

export default async function AdminLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	const supabase = await createClient()
	let user = null
	try {
		const { data } = await supabase.auth.getUser()
		user = data.user
	} catch (err) {
		// El refresh token es inválido o expiró — redirigimos a login.
		console.error('Admin layout session refresh failed:', err)
	}

	if (!user) {
		redirect('/login')
	}

	const { data: adminProfile, error } = await supabase
		.from('admin_profile')
		.select('role')
		.eq('id', user.id)
		.maybeSingle()
	const isSuperadmin = adminProfile?.role === 'superadmin'

	if (error || !adminProfile || !ADMIN_ROLES.has(adminProfile.role)) {
		redirect('/')
	}

	const signOut = async () => {
		'use server'

		const supabase = await createClient()
		await supabase.auth.signOut()
		redirect('/login')
	}

	return (
		<div className="flex h-screen w-full overflow-hidden bg-[#f4f4f4]">
			<aside className="flex h-full w-72 shrink-0 flex-col border-r border-[#D3D3D3] bg-white">
				<div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
					<div>
						<Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.24em] text-[#0047ab] transition duration-200 hover:text-[#191970]">
							<span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#0047ab] text-xs font-black text-white shadow-[0_10px_24px_rgba(0,71,171,0.2)]">
								SS
							</span>
							Stax Store
						</Link>
						<p className="mt-3 text-sm leading-6 text-slate-500">Panel interno para gestión comercial, inventario y configuración.</p>
					</div>

					<AdminNav />

					<div className="mt-auto border-t border-slate-200 pt-5 text-xs leading-5 text-slate-500">
						Las acciones administrativas se restringen a usuarios con perfil en la tabla admin_profile.
					</div>
				</div>
			</aside>

			<div className="flex-1 flex flex-col overflow-hidden">
				<header className="h-16 min-h-16 shrink-0 border-b border-[#D3D3D3] bg-white flex items-center justify-between px-6">
					<div>
						<p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Stax Store</p>
						<div className="flex items-center gap-2">
							<h1 className="text-lg font-semibold tracking-[-0.03em] text-slate-900">Stax Store | Admin</h1>
							{isSuperadmin ? (
								<span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-700">
									Superadmin activo
								</span>
							) : null}
						</div>
					</div>

					<form action={signOut}>
						<button
							type="submit"
							className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition duration-200 hover:border-slate-300 hover:bg-slate-50 hover:text-[#0047ab] hover:shadow-[0_10px_24px_rgba(15,23,42,0.05)] focus:outline-none focus:ring-2 focus:ring-[#0047ab]/20 focus:ring-offset-2"
						>
							Cerrar Sesión
						</button>
					</form>
				</header>

				<main className="flex-1 overflow-y-auto p-6 md:p-8">
					<L2AuthProvider>{children}</L2AuthProvider>
				</main>
			</div>
		</div>
	)
}