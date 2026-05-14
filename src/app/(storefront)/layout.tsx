import Navbar from '@/components/storefront/Navbar'
import Footer from '@/components/storefront/Footer'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import MaintenanceScreen from '@/components/MaintenanceScreen'

export default async function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const supabase = await createClient()
  const { data: categories } = await supabase
    .from('category')
    .select('id, name, slug, icon_class, navbar_index')
    .eq('is_active', true)
    .eq('show_in_navbar', true)
    .order('navbar_index', { ascending: true })
    .order('name', { ascending: true })

  // Read settings directly from the DB using service role to avoid caching layers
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
