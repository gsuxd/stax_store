
import Link from 'next/link'

export default function MaintenanceScreen({ message }: { message?: string }) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#f8fafc] p-6">
      <div className="max-w-2xl w-full rounded-2xl border border-[#e5e7eb] bg-white p-8 text-center">
        <h1 style={{ fontFamily: 'var(--font-display)' }} className="text-3xl font-black text-[#111827]">Sitio en mantenimiento</h1>
        <p className="mt-4 text-sm text-slate-600">{message ?? 'Estamos realizando mejoras. Volveremos en breve.'}</p>
        <div className="mt-6">
          <Link href="/" className="inline-flex items-center gap-2 rounded-2xl bg-(--primary) px-4 py-2 text-sm font-semibold text-white">Volver al inicio</Link>
        </div>
      </div>
    </main>
  )
}
