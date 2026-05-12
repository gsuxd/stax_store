import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import SaleForm, { type SaleProduct } from '@/components/admin/SaleForm'
import AdminHeader from '@/components/ui/AdminHeader'

export default async function NewSalePage() {
	const supabase = await createClient()

	const { data: products, error } = await supabase
		.from('product')
		.select('id, name, image_url, price_usd, product_variant(id, name, sku, stock, attributes, price_adjustment)')
		.order('name', { ascending: true })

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

			<SaleForm products={(products as unknown as SaleProduct[]) ?? []} />
		</div>
	)
}
