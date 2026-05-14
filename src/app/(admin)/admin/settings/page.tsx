import AdminHeader from '@/components/ui/AdminHeader'
import { createClient } from '@/lib/supabase/server'
import { getSiteSettings, updateSiteSettings } from '@/actions/app-settings'
import { redirect } from 'next/navigation'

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
        <form action={updateSiteSettings} className="grid gap-6">
          <label htmlFor="registration_open" className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-4">
              <div className="relative">
                <input id="registration_open" name="registration_open" type="checkbox" defaultChecked={!!settings?.registration_open} className="peer sr-only" />
                <div className="w-11 h-6 rounded-full bg-[#e6e6e6] peer-checked:bg-(--primary) transition-colors" />
                <div className="absolute left-0 top-0 mt-0.5 ml-0.5 h-5 w-5 rounded-full bg-white shadow transform peer-checked:translate-x-5 transition-transform" />
              </div>
              <div>
                <div className="text-sm font-medium">Permitir registro de nuevos usuarios</div>
                <div className="text-xs text-slate-500">Cuando está desactivado, nuevos registros serán rechazados.</div>
              </div>
            </div>
            <div />
          </label>

          <label htmlFor="maintenance_mode" className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-4">
              <div className="relative">
                <input id="maintenance_mode" name="maintenance_mode" type="checkbox" defaultChecked={!!settings?.maintenance_mode} className="peer sr-only" />
                <div className="w-11 h-6 rounded-full bg-[#e6e6e6] peer-checked:bg-(--primary) transition-colors" />
                <div className="absolute left-0 top-0 mt-0.5 ml-0.5 h-5 w-5 rounded-full bg-white shadow transform peer-checked:translate-x-5 transition-transform" />
              </div>
              <div>
                <div className="text-sm font-medium">Modo mantenimiento</div>
                <div className="text-xs text-slate-500">Redirige usuarios no administradores a la página de mantenimiento.</div>
              </div>
            </div>
            <div />
          </label>

          <div className="grid gap-2 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-medium">Duración de sesión (minutos)</span>
              <input name="session_duration_minutes" type="number" min={15} max={60 * 24 * 30} defaultValue={settings?.session_duration_minutes ?? 120} className="h-10 rounded-2xl border px-3" />
              <span className="text-xs text-slate-500">Valor mínimo recomendado: 15 minutos.</span>
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-medium">Límite de intentos de inicio de sesión</span>
              <input name="max_login_attempts" type="number" min={1} max={20} defaultValue={settings?.max_login_attempts ?? 5} className="h-10 rounded-2xl border px-3" />
              <span className="text-xs text-slate-500">Si se excede, el administrador puede investigar y bloquear la cuenta manualmente.</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="submit" className="inline-flex h-11 items-center justify-center rounded-2xl bg-(--primary) px-4 text-sm font-semibold text-white">Guardar</button>
          </div>
        </form>
      </section>
    </div>
  )
}
