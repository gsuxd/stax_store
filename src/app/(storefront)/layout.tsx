import Navbar from '@/components/storefront/Navbar'
import Footer from '@/components/storefront/Footer'

export default function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Navbar />
      <main className="w-full">{children}</main>
      <Footer />
    </div>
  )
}
