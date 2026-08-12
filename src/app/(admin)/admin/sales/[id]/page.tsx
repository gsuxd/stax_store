import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import SaleDetailClient from '@/components/admin/SaleDetailClient'
import { getSiteSettings } from '@/actions/app-settings'

export default async function SaleDetailPage({
	params,
}: {
	params: Promise<{ id: string }>
}) {
	const { id } = await params
	const supabase = createServiceClient()

	const [saleResult, siteSettings] = await Promise.all([
		supabase
			.from('sale')
			.select(`
				*,
				customer_profile!sale_customer_profile_id_fkey(full_name, phone_number, shipping_address, dni),
				sale_item(
					id,
					quantity,
					unit_price_usd,
					product(name, image_url, product_image(image_url)),
					product_variant(name, sku, attributes)
				)
			`)
			.eq('id', id)
			.single(),
		getSiteSettings(),
	])

	const { data: sale, error } = saleResult

	if (error || !sale) {
		logger.warn('SaleDetailPage', 'Venta no encontrada', { saleId: id, error: error?.message })
		notFound()
	}

	return (
		<div className="space-y-6">
			<header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">Ventas</p>
					<h2
						style={{ fontFamily: 'var(--font-display)' }}
						className="mt-2 text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl"
					>
						Detalle de Venta
					</h2>
					<p className="mt-1 font-mono text-sm text-slate-400">#{id.slice(0, 8).toUpperCase()}</p>
				</div>
				<Link
					href="/admin/sales"
					className="inline-flex h-10 items-center justify-center rounded-xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
				>
					Volver a ventas
				</Link>
			</header>

			<SaleDetailClient
				sale={sale as any}
				nationalShippingCompanies={(siteSettings as any)?.national_shipping_companies ?? []}
			/>
		</div>
	)
}
