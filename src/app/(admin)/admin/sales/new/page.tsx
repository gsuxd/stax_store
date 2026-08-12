import Link from 'next/link'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import SaleForm, { type SaleProduct } from '@/components/admin/SaleForm'
import AdminHeader from '@/components/ui/AdminHeader'
import type { PromotionOption } from '@/types/promotions'
import type { SavedCartItem } from '@/actions/cart'
import { getSiteSettings } from '@/actions/app-settings'

export type PreloadedCart = {
  id: string
  customer_name: string | null
  customer_phone: string | null
  items: SavedCartItem[]
}

export default async function NewSalePage({
  searchParams,
}: {
  searchParams: Promise<{ cartId?: string }>
}) {
  const { cartId } = await searchParams
  const supabase = await createClient()

  const [productsResult, promotionsResult, cartResult, siteSettings] = await Promise.all([
    supabase
      .from('product')
      .select('id, name, image_url, price_usd, product_variant(id, name, sku, stock, attributes, price_adjustment)')
      .order('name', { ascending: true }),

    supabase
      .from('promotion')
      .select('id, name, discount_type, discount_value, target_type, min_price_threshold')
      .eq('is_active', true)
      .order('name', { ascending: true }),

    cartId
      ? supabase.from('saved_cart' as any).select('*').eq('id', cartId).single()
      : Promise.resolve(null),

    getSiteSettings(),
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

  // Preparar datos precargados del carrito
  let preloadedCart: PreloadedCart | undefined
  if (cartResult && !(cartResult instanceof Promise) && (cartResult as any).data) {
    const c = (cartResult as any).data
    preloadedCart = {
      id: c.id,
      customer_name: c.customer_name,
      customer_phone: c.customer_phone,
      items: (c.cart_data as SavedCartItem[]) ?? [],
    }
  }

  if (error) {
    logger.error('NewSalePage', 'Error al cargar productos', { error: error.message })
    return (
      <div className="space-y-6">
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
    <div className="space-y-6">
      <AdminHeader
        title={preloadedCart ? 'Convertir Carrito en Venta' : 'Registrar Nueva Venta'}
        section="Ventas"
        actionButton={
          <div className="flex gap-2">
            {preloadedCart && (
              <Link
                href="/admin/saved-carts"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
              >
                ← Volver a carritos
              </Link>
            )}
            <Link
              href="/admin/sales"
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
            >
              Volver a ventas
            </Link>
          </div>
        }
      />

      {preloadedCart && (
        <div className="rounded-2xl border border-(--border) bg-(--bg-soft)/30 p-4 text-sm">
          <p className="font-semibold text-(--foreground)">
            📋 Precargando carrito <code className="rounded bg-(--bg-soft) px-1.5 py-0.5 font-mono text-xs">{preloadedCart.id.slice(0, 8)}</code>
          </p>
          <p className="mt-1 text-(--text-3)">
            Los datos del cliente y productos se han precargado. Revisa y completa los datos de pago antes de registrar la venta.
          </p>
        </div>
      )}

      <SaleForm
        products={(products as unknown as SaleProduct[]) ?? []}
        promotions={promotions}
        preloadedCart={preloadedCart}
        paymentTypesUsd={(siteSettings as any)?.payment_types_usd ?? []}
        paymentTypesVes={(siteSettings as any)?.payment_types_ves ?? []}
        nationalShippingCompanies={(siteSettings as any)?.national_shipping_companies ?? []}
      />
    </div>
  )
}
