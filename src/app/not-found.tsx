import Link from 'next/link'

export default function NotFoundPage() {
  return (
    <section className="mx-auto flex min-h-[60vh] w-full max-w-7xl flex-col items-center justify-center px-5 py-16 text-center">
      <h1 className="text-8xl font-black text-(--primary)">404</h1>
      <h2 className="mt-4 text-2xl font-bold text-[#111827]">Página no encontrada</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-[#6b7280]">
        La página que buscas no existe o ha sido movida.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex h-11 items-center justify-center rounded-2xl bg-(--primary) px-6 text-sm font-semibold text-white transition hover:bg-(--primary-dark)"
      >
        Volver al inicio
      </Link>
    </section>
  )
}
