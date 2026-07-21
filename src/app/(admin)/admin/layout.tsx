import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import AdminShell from '@/components/admin/AdminShell'
import { L2AuthProvider } from '@/components/auth/L2AuthProvider'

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
	let user = null
	try {
		const { data } = await supabase.auth.getUser()
		user = data.user
	} catch (err) {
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
		logger.warn('AdminLayout', 'Acceso denegado al panel', {
			userId: user.id,
			hasProfile: Boolean(adminProfile),
			role: adminProfile?.role,
		})
		redirect('/')
	}

	const signOut = async () => {
		'use server'

		const supabase = await createClient()
		await supabase.auth.signOut()
		redirect('/login')
	}

	return (
		<AdminShell isSuperadmin={isSuperadmin} signOutAction={signOut}>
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