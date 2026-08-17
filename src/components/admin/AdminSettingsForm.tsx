'use client'

import { useState } from 'react'
import { updateSiteSettings } from '@/actions/app-settings'
import { useL2Auth } from '@/components/auth/L2AuthProvider'
import { Plus, X } from 'lucide-react'
import { DELIVERY_ENABLED } from '@/lib/feature-flags'

type AdminSettingsFormProps = {
  settings: any
}

export default function AdminSettingsForm({ settings }: AdminSettingsFormProps) {
  const { requireL2 } = useL2Auth()

  const [usdPaymentTypes, setUsdPaymentTypes] = useState<string[]>(
    Array.isArray(settings?.payment_types_usd) ? settings.payment_types_usd : []
  )
  const [vesPaymentTypes, setVesPaymentTypes] = useState<string[]>(
    Array.isArray(settings?.payment_types_ves) ? settings.payment_types_ves : []
  )
  const [newUsdType, setNewUsdType] = useState('')
  const [newVesType, setNewVesType] = useState('')
  // Empresas de envío nacional: solo se leen / escriben cuando
  // DELIVERY_ENABLED es true. Mantener el estado siempre inicializado
  // evita warnings cuando el flag está en false (la sección queda oculta
  // y nunca se accede al state desde la UI).
  const [shippingCompanies, setShippingCompanies] = useState<string[]>(
    DELIVERY_ENABLED && Array.isArray(settings?.national_shipping_companies)
      ? settings.national_shipping_companies
      : [],
  )
  const [newShippingCompany, setNewShippingCompany] = useState('')

  const handleUpdate = async (formData: FormData) => {
    if (!(await requireL2())) return
    formData.append('payment_types_usd', JSON.stringify(usdPaymentTypes))
    formData.append('payment_types_ves', JSON.stringify(vesPaymentTypes))
    // Solo enviar el campo de empresas de envío cuando el flag está activo,
    // para no persistir datos innecesarios.
    if (DELIVERY_ENABLED) {
      formData.append('national_shipping_companies', JSON.stringify(shippingCompanies))
    }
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

      {/* Payment Types - USD */}
      <div className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
        <h3 className="text-sm font-bold text-[#111827] mb-3">Tipos de pago — USD</h3>
        <div className="flex flex-wrap gap-2 mb-3">
          {usdPaymentTypes.map((type, i) => (
            <span key={i} className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#d3d3d3] px-3 py-1.5 text-xs font-medium">
              {type}
              <button type="button" onClick={() => setUsdPaymentTypes(usdPaymentTypes.filter((_, j) => j !== i))} className="text-slate-400 hover:text-red-500">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newUsdType}
            onChange={(e) => setNewUsdType(e.target.value)}
            placeholder="Ej: Transferencia, Zelle, Efectivo..."
            className="h-9 flex-1 rounded-xl border border-[#d3d3d3] bg-white px-3 text-xs outline-none focus:border-[#0047AB]"
          />
          <button
            type="button"
            onClick={() => {
              const trimmed = newUsdType.trim()
              if (trimmed && !usdPaymentTypes.includes(trimmed)) {
                setUsdPaymentTypes([...usdPaymentTypes, trimmed])
                setNewUsdType('')
              }
            }}
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#0047AB] px-3 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Agregar
          </button>
        </div>
      </div>

      {/* Payment Types - VES */}
      <div className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
        <h3 className="text-sm font-bold text-[#111827] mb-3">Tipos de pago — Bs</h3>
        <div className="flex flex-wrap gap-2 mb-3">
          {vesPaymentTypes.map((type, i) => (
            <span key={i} className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#d3d3d3] px-3 py-1.5 text-xs font-medium">
              {type}
              <button type="button" onClick={() => setVesPaymentTypes(vesPaymentTypes.filter((_, j) => j !== i))} className="text-slate-400 hover:text-red-500">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newVesType}
            onChange={(e) => setNewVesType(e.target.value)}
            placeholder="Ej: Transferencia, Pago móvil, Efectivo..."
            className="h-9 flex-1 rounded-xl border border-[#d3d3d3] bg-white px-3 text-xs outline-none focus:border-[#0047AB]"
          />
          <button
            type="button"
            onClick={() => {
              const trimmed = newVesType.trim()
              if (trimmed && !vesPaymentTypes.includes(trimmed)) {
                setVesPaymentTypes([...vesPaymentTypes, trimmed])
                setNewVesType('')
              }
            }}
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#0047AB] px-3 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Agregar
          </button>
        </div>
      </div>

      {/* National Shipping Companies — solo visible cuando DELIVERY_ENABLED */}
      {DELIVERY_ENABLED && (
        <div className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
          <h3 className="text-sm font-bold text-[#111827] mb-3">Empresas de envío nacional</h3>
          <div className="flex flex-wrap gap-2 mb-3">
            {shippingCompanies.map((company, i) => (
              <span key={i} className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#d3d3d3] px-3 py-1.5 text-xs font-medium">
                {company}
                <button type="button" onClick={() => setShippingCompanies(shippingCompanies.filter((_, j) => j !== i))} className="text-slate-400 hover:text-red-500">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newShippingCompany}
              onChange={(e) => setNewShippingCompany(e.target.value)}
              placeholder="Ej: MRW, Zoom, Domesa..."
              className="h-9 flex-1 rounded-xl border border-[#d3d3d3] bg-white px-3 text-xs outline-none focus:border-[#0047AB]"
            />
            <button
              type="button"
              onClick={() => {
                const trimmed = newShippingCompany.trim()
                if (trimmed && !shippingCompanies.includes(trimmed)) {
                  setShippingCompanies([...shippingCompanies, trimmed])
                  setNewShippingCompany('')
                }
              }}
              className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#0047AB] px-3 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Agregar
            </button>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button type="submit" className="inline-flex h-11 items-center justify-center rounded-2xl bg-(--primary) px-4 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark)">Guardar</button>
      </div>
    </form>
  )
}
