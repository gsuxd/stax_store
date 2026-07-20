import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AdminShell from '@/components/admin/AdminShell'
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
		<AdminShell isSuperadmin={isSuperadmin} signOutAction={signOut}>
			<L2AuthProvider>{children}</L2AuthProvider>
		</AdminShell>
	)
}