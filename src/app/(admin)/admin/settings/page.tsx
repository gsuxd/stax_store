import AdminHeader from '@/components/ui/AdminHeader'
import { createClient } from '@/lib/supabase/server'
import { getSiteSettings } from '@/actions/app-settings'
import { redirect } from 'next/navigation'
import AdminSettingsForm from '@/components/admin/AdminSettingsForm'

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ message?: string; error?: string }> }) {
  const { message, error } = await searchParams

  const auth = await createClient()
  const { data: { user } } = await auth.auth.getUser()
  if (!user) return null

  // ensure superadmin only
  const { data: adminProfile } = await auth.from('admin_profile').select('role').eq('id', user.id).maybeSingle()
  if (!adminProfile) return redirect('/')
  if (adminProfile.role !== 'superadmin') return redirect('/admin')

  const settings = await getSiteSettings()

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminHeader title="Configuración del sitio" section="Administración" description="Ajustes globales del storefront y comportamientos de sesiones." />

      {message || error ? (
        <div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${error ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
          {error || message}
        </div>
      ) : null}

      <section className="rounded-3xl border border-[#e5e7eb] bg-white p-6">
        <AdminSettingsForm settings={settings} />
      </section>
    </div>
  )
}
