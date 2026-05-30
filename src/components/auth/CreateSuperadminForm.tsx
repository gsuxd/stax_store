'use client'

import { useState, useRef } from 'react'
import { ArrowRight, LockKeyhole, ShieldCheck, Eye, EyeOff } from 'lucide-react'
import { createInitialSuperadmin } from '@/actions/setup'

type CreateSuperadminFormProps = {
  initialMessage?: string | null
}

export default function CreateSuperadminForm({ initialMessage }: CreateSuperadminFormProps) {
  const [message] = useState<string | null>(initialMessage ?? null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    setError(null)

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '')
    const confirmPassword = String(formData.get('confirmPassword') ?? '')

    if (!email || !password || !confirmPassword) {
      event.preventDefault()
      setError('Completa todos los campos.')
      return
    }

    if (password !== confirmPassword) {
      event.preventDefault()
      setError('Las contraseñas no coinciden.')
      return
    }

    if (password.length < 8) {
      event.preventDefault()
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    // Validación OK — el form se envía al server action normalmente
  }

  return (
    <section className="flex w-full items-center justify-center lg:w-[54%]">
      <div className="stx-hover-lift w-full max-w-md rounded-[28px] border border-white/70 bg-white/92 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur sm:p-8">
        <div className="mb-8 lg:hidden">
          <span
            style={{ fontFamily: 'var(--font-display)' }}
            className="inline-flex items-center gap-2 text-2xl font-black tracking-[-0.04em] text-[#0047AB]"
          >
            Stax<span className="text-[#1c1c1c]">Store</span>
          </span>
          <p className="mt-3 text-sm leading-6 text-[#4a4a4a]">Configuración inicial del panel.</p>
        </div>

        <div className="hidden lg:block">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Configuración inicial
          </div>
          <h2
            style={{ fontFamily: 'var(--font-display)' }}
            className="mt-3 text-3xl font-black tracking-[-0.04em] text-[#1c1c1c]"
          >
            Crear cuenta de superadministrador
          </h2>
          <p className="mt-3 text-sm leading-6 text-[#4a4a4a]">
            No se detectó ningún administrador en el sistema. Crea la cuenta principal para gestionar la tienda.
          </p>
        </div>

        {(message ?? error) ? (
          <div className={`mt-6 rounded-2xl border px-4 py-3 text-sm font-medium ${error ? 'border-red-200 bg-red-50 text-red-900' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
            {error ?? message}
          </div>
        ) : null}

        <form ref={formRef} action={createInitialSuperadmin} onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-semibold text-[#1c1c1c]">
              Correo electrónico
            </label>
            <div className="relative">
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="admin@staxstore.com"
                required
                className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 pr-12 text-sm text-[#1c1c1c] outline-none transition duration-200 placeholder:text-[#8a8a8a] focus:border-[#0047ab] focus:bg-white"
              />
              <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-[#8a8a8a]">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current stroke-2">
                  <path d="M4 6h16v12H4z" />
                  <path d="m4 8 8 5 8-5" />
                </svg>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-semibold text-[#1c1c1c]">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres"
                required
                minLength={8}
                className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 pr-12 text-sm text-[#1c1c1c] outline-none transition duration-200 placeholder:text-[#8a8a8a] focus:border-[#0047ab] focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#8a8a8a] transition hover:text-[#0047ab]"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="confirmPassword" className="text-sm font-semibold text-[#1c1c1c]">
              Confirmar contraseña
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repite la contraseña"
                required
                className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 pr-12 text-sm text-[#1c1c1c] outline-none transition duration-200 placeholder:text-[#8a8a8a] focus:border-[#0047ab] focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#8a8a8a] transition hover:text-[#0047ab]"
                tabIndex={-1}
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <button
              type="submit"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0047ab] px-5 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(0,71,171,0.24)] transition duration-200 hover:bg-[#191970] hover:shadow-[0_14px_28px_rgba(0,71,171,0.28)] focus:outline-none focus:ring-2 focus:ring-[#0047ab]/30 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LockKeyhole className="h-4 w-4" />
              Crear superadministrador
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>

        <div className="mt-6 rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 py-3 text-xs leading-5 text-[#4a4a4a]">
          Esta cuenta tendrá control total sobre la tienda. Podrás crear administradores adicionales y gestionar usuarios una vez que hayas iniciado sesión.
        </div>
      </div>
    </section>
  )
}
