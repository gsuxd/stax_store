import Navbar from '@/components/storefront/Navbar'
import Footer from '@/components/storefront/Footer'
import { createClient } from '@/lib/supabase/server'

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

  return (
    <div className="min-h-screen bg-(--background)">
      <Navbar categories={categories ?? []} />
      <main className="w-full">{children}</main>
      <Footer />
    </div>
  )
}
