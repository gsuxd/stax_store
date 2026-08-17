import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import AdminShell from '@/components/admin/AdminShell'
import { L2AuthProvider } from '@/components/auth/L2AuthProvider'
import { adminSignOutAction } from '@/actions/admin-auth'

const ADMIN_ROLES = new Set(['admin', 'superadmin'])

function AdminLayoutFallback() {
	return (
		<div className="flex min-h-screen items-center justify-center bg-[#f8fbff]">
			<div className="flex flex-col items-center gap-3">
				<div className="h-10 w-10 animate-spin rounded-full border-2 border-[#0047AB] border-t-transparent" />
				<p className="text-sm font-medium text-slate-500">Cargando panel…</p>
			</div>
		</div>
	)
}

async function AdminLayoutContent({ children }: { children: React.ReactNode }) {
	const supabase = await createClient()

	// Lanzamos getUser y, en paralelo, la query de admin_profile no se puede
	// hasta tener el user.id, pero sí podemos lanzar la lectura de la cookie
	// de sesión en paralelo con el redirect-check. Aun así, el cuello de botella
	// real es getUser, así que lo optimizamos manejando el error rápido.
	const { data, error: userError } = await supabase.auth.getUser()
	const user = data?.user ?? null

	if (userError) {
		console.error('Admin layout session refresh failed:', userError)
	}
	if (!user) {
		redirect('/login')
	}

	// Una vez tenemos el user, la query a admin_profile es local y rápida.
	const { data: adminProfile, error } = await supabase
		.from('admin_profile')
		.select('role')
		.eq('id', user.id)
		.maybeSingle()
	const isSuperadmin = adminProfile?.role === 'superadmin'

	if (error || !adminProfile || !ADMIN_ROLES.has(adminProfile.role)) {
		logger.warn('AdminLayout', 'Acceso denegado al panel', {
			userId: user.id,
			hasProfile: Boolean(adminProfile),
			role: adminProfile?.role,
		})
		redirect('/')
	}

	// 2.9: la server action se importa desde su módulo dedicado para que su
	// action ID sea estable entre renders (un `'use server'` inline dentro
	// del cuerpo de un server component lo reconstruye cada render).
	return (
		<AdminShell isSuperadmin={isSuperadmin} signOutAction={adminSignOutAction}>
			<L2AuthProvider>{children}</L2AuthProvider>
		</AdminShell>
	)
}

export default function AdminLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	return (
		<Suspense fallback={<AdminLayoutFallback />}>
			<AdminLayoutContent>{children}</AdminLayoutContent>
		</Suspense>
	)
}