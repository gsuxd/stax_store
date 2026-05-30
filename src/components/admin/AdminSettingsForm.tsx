'use client'

import { updateSiteSettings } from '@/actions/app-settings'
import { useL2Auth } from '@/components/auth/L2AuthProvider'

type AdminSettingsFormProps = {
  settings: any
}

export default function AdminSettingsForm({ settings }: AdminSettingsFormProps) {
  const { requireL2 } = useL2Auth()

  const handleUpdate = async (formData: FormData) => {
    if (!(await requireL2())) return
    await updateSiteSettings(formData)
  }

  return (
    <form action={handleUpdate} className="grid gap-6">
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

      <label className="grid gap-2">
        <span className="text-sm font-medium">Número de WhatsApp para checkout</span>
        <input
          name="whatsapp_number"
          type="text"
          defaultValue={settings?.whatsapp_number ?? ''}
          placeholder="Ej: 584141234567"
          className="h-10 rounded-2xl border px-3 font-mono text-sm"
        />
        <span className="text-xs text-slate-500">Código de país + número, sin espacios ni símbolos. Este número recibirá los pedidos del storefront.</span>
      </label>

      <div className="flex justify-end gap-3 pt-2">
        <button type="submit" className="inline-flex h-11 items-center justify-center rounded-2xl bg-(--primary) px-4 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark)">Guardar</button>
      </div>
    </form>
  )
}
