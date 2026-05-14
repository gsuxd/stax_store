import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import SaleForm, { type SaleProduct } from '@/components/admin/SaleForm'
import AdminHeader from '@/components/ui/AdminHeader'
import type { PromotionOption } from '@/types/promotions'

export default async function NewSalePage() {
  const supabase = await createClient()

  const [productsResult, promotionsResult] = await Promise.all([
    supabase
      .from('product')
      .select('id, name, image_url, price_usd, product_variant(id, name, sku, stock, attributes, price_adjustment)')
      .order('name', { ascending: true }),

    supabase
      .from('promotion')
      .select('id, name, discount_type, discount_value, target_type, min_price_threshold')
      .eq('is_active', true)
      .order('name', { ascending: true }),
  ])

  const { data: products, error } = productsResult

  const promotions: PromotionOption[] = (promotionsResult.data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    discount_type: p.discount_type,
    discount_value: Number(p.discount_value),
    target_type: p.target_type,
    min_price_threshold: p.min_price_threshold != null ? Number(p.min_price_threshold) : null,
  }))

  if (error) {
    console.log('Error fetching products for sale form:', error)
    return (
      <div className="space-y-6 p-6 lg:p-8">
        <AdminHeader
          title="Registrar Nueva Venta"
          section="Ventas"
          actionButton={
            <Link
              href="/admin/sales"
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
            >
              Volver a ventas
            </Link>
          }
        />

        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          No se pudieron cargar los productos para la venta.
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6 lg:p-8">
      <AdminHeader
        title="Registrar Nueva Venta"
        section="Ventas"
        actionButton={
          <Link
            href="/admin/sales"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
          >
            Volver a ventas
          </Link>
        }
      />

      <SaleForm
        products={(products as unknown as SaleProduct[]) ?? []}
        promotions={promotions}
      />
    </div>
  )
}
