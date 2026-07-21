import { Suspense } from 'react'
import Navbar from '@/components/storefront/Navbar'
import Footer from '@/components/storefront/Footer'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import MaintenanceScreen from '@/components/MaintenanceScreen'

function StorefrontLayoutFallback() {
	return (
		<div className="flex min-h-screen items-center justify-center bg-white">
			<div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0047AB] border-t-transparent" />
		</div>
	)
}

async function StorefrontLayoutContent({ children }: { children: React.ReactNode }) {
	const supabase = await createClient()
	const { data: categories } = await supabase
		.from('category')
		.select('id, name, slug, icon_class, navbar_index')
		.eq('is_active', true)
		.eq('show_in_navbar', true)
		.order('navbar_index', { ascending: true })
		.order('name', { ascending: true })

	const service = createServiceClient()
	const { data: gs } = await service.from('global_settings').select('maintenance_mode').eq('id', 1).maybeSingle()
	const maintenanceMode = !!gs?.maintenance_mode

	if (maintenanceMode) {
		const {
			data: { user },
		} = await supabase.auth.getUser()

		if (!user) {
			return <MaintenanceScreen />
		}

		const { data: adminProfile } = await supabase.from('admin_profile').select('role').eq('id', user.id).maybeSingle()
		const role = adminProfile?.role ?? null
		if (role !== 'admin' && role !== 'superadmin') {
			return <MaintenanceScreen />
		}
	}

	return (
		<div className="min-h-screen bg-(--background)">
			<Navbar categories={categories ?? []} />
			<main className="w-full">{children}</main>
			<Footer />
		</div>
	)
}

export default function StorefrontLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	return (
		<Suspense fallback={<StorefrontLayoutFallback />}>
			<StorefrontLayoutContent>{children}</StorefrontLayoutContent>
		</Suspense>
	)
}