import Link from 'next/link'
import Image from 'next/image'

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M20.52 3.48A11.88 11.88 0 0 0 12.06.02C5.5.02.17 5.35.17 11.91c0 2.1.55 4.15 1.6 5.95L.02 24l6.3-1.66a11.9 11.9 0 0 0 5.74 1.46h.01c6.56 0 11.9-5.33 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42ZM12.07 21.8h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.74.98 1-3.64-.23-.37a9.9 9.9 0 0 1-1.52-5.27c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.12 1.03 6.99 2.92a9.83 9.83 0 0 1 2.9 6.98c0 5.45-4.44 9.89-9.9 9.89Zm5.43-7.43c-.3-.15-1.78-.88-2.05-.98-.27-.1-.47-.15-.67.15-.2.3-.77.98-.95 1.18-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.8-1.67-2.1-.17-.3-.02-.47.13-.62.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.53-.08-.15-.67-1.63-.92-2.24-.24-.57-.48-.5-.67-.5h-.57c-.2 0-.53.08-.8.38-.27.3-1.03 1-1.03 2.43s1.05 2.82 1.2 3.02c.15.2 2.06 3.15 5 4.42.7.3 1.25.48 1.68.62.7.22 1.33.19 1.83.11.56-.08 1.78-.73 2.03-1.43.25-.7.25-1.31.18-1.43-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  )
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M7.75 2h8.5A5.76 5.76 0 0 1 22 7.75v8.5A5.76 5.76 0 0 1 16.25 22h-8.5A5.76 5.76 0 0 1 2 16.25v-8.5A5.76 5.76 0 0 1 7.75 2Zm0 1.8A3.96 3.96 0 0 0 3.8 7.75v8.5a3.96 3.96 0 0 0 3.95 3.95h8.5a3.96 3.96 0 0 0 3.95-3.95v-8.5a3.96 3.96 0 0 0-3.95-3.95h-8.5Zm8.95 1.35a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4ZM12 6.86a5.14 5.14 0 1 1 0 10.28 5.14 5.14 0 0 1 0-10.28Zm0 1.8a3.34 3.34 0 1 0 0 6.68 3.34 3.34 0 0 0 0-6.68Z" />
    </svg>
  )
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M14.8 2h2.65c.2 1.56 1.1 2.95 2.45 3.8.8.5 1.72.76 2.65.76v2.68a8.07 8.07 0 0 1-4.85-1.58v7.2a6.86 6.86 0 1 1-6.86-6.86c.24 0 .48.02.72.05v2.74a4.13 4.13 0 0 0-.72-.07 4.12 4.12 0 1 0 4.12 4.12V2Z" />
    </svg>
  )
}

export default function Footer() {
  return (
    <footer className="mt-14 bg-[#1d1d1f] text-white">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <Image
            src="/logo.png"
            alt="Shop Stax"
            width={120}
            height={36}
            className="h-9 w-auto brightness-0 invert"
          />
          <p className="mt-4 max-w-sm text-sm text-white/75">
            Tu destino favorito para moda, belleza, hogar y estilo de vida. Calidad garantizada a un precio justo.
          </p>
          <div className="mt-5 flex items-center gap-2">
            <a
              href="#"
              aria-label="Instagram"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              <InstagramIcon className="h-4 w-4" />
            </a>
            <a
              href="#"
              aria-label="TikTok"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              <TikTokIcon className="h-4 w-4" />
            </a>
            <a
              href="#"
              aria-label="WhatsApp"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              <WhatsAppIcon className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-white/90">Tienda</h4>
          <div className="mt-4 space-y-2 text-sm text-white/75">
            <Link href="/" className="block transition hover:text-white">
              Ropa
            </Link>
            <Link href="/" className="block transition hover:text-white">
              Belleza
            </Link>
            <Link href="/" className="block transition hover:text-white">
              Hogar
            </Link>
            <Link href="/" className="block transition hover:text-white">
              Deportes
            </Link>
            <Link href="/" className="block transition hover:text-white">
              Ofertas
            </Link>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-white/90">Ayuda</h4>
          <div className="mt-4 space-y-2 text-sm text-white/75">
            <button type="button" className="block transition hover:text-white">
              Centro de ayuda
            </button>
            <button type="button" className="block transition hover:text-white">
              Seguimiento de pedido
            </button>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-white/90">Empresa</h4>
          <div className="mt-4 space-y-2 text-sm text-white/75">
            <button type="button" className="block transition hover:text-white">
              Nosotros
            </button>
            <button type="button" className="block transition hover:text-white">
              Blog
            </button>
            <button type="button" className="block transition hover:text-white">
              Trabaja con nosotros
            </button>
            <button type="button" className="block transition hover:text-white">
              Prensa
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-sm text-white/70 sm:px-6">
          <p>© 2025 Shop Stax. Todos los derechos reservados.</p>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-white/20 px-3 py-1 text-xs">USDT</span>
            <span className="rounded-full border border-white/20 px-3 py-1 text-xs">PayPal</span>
            <span className="rounded-full border border-white/20 px-3 py-1 text-xs">Zelle</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
