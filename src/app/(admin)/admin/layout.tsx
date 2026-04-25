import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])

const navigationItems = [
	{ href: '/admin', label: 'Dashboard' },
	{ href: '/admin/products', label: 'Productos' },
	{ href: '/admin/inventory', label: 'Inventario' },
	{ href: '/admin/categories', label: 'Categorías' },
	{ href: '/admin/brands', label: 'Marcas' },
	{ href: '/admin/configuracion', label: 'Configuración' },
]

export default async function AdminLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		redirect('/login')
	}

	const { data: adminProfile, error } = await supabase
		.from('admin_profile')
		.select('role')
		.eq('id', user.id)
		.maybeSingle()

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

					<nav>
						<p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Navegación</p>
						<ul className="mt-4 space-y-1">
							{navigationItems.map((item) => (
								<li key={item.href}>
									<Link
										href={item.href}
										className="flex items-center justify-between rounded-2xl border border-transparent px-4 py-3 text-sm font-medium text-slate-700 transition duration-200 hover:border-slate-200 hover:bg-slate-50 hover:text-[#0047ab] hover:shadow-[0_10px_24px_rgba(15,23,42,0.04)]"
									>
										<span>{item.label}</span>
										<span className="h-2 w-2 rounded-full bg-slate-300" aria-hidden="true" />
									</Link>
								</li>
							))}
						</ul>
					</nav>

					<div className="mt-auto border-t border-slate-200 pt-5 text-xs leading-5 text-slate-500">
						Las acciones administrativas se restringen a usuarios con perfil en la tabla admin_profile.
					</div>
				</div>
			</aside>

			<div className="flex-1 flex flex-col overflow-hidden">
				<header className="h-16 min-h-16 shrink-0 border-b border-[#D3D3D3] bg-white flex items-center justify-between px-6">
					<div>
						<p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Stax Store</p>
						<h1 className="text-lg font-semibold tracking-[-0.03em] text-slate-900">Stax Store | Admin</h1>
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

				<main className="flex-1 overflow-y-auto p-6 md:p-8">{children}</main>
			</div>
		</div>
	)
}