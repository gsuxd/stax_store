import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import SalesHubClient from '@/components/admin/SalesHubClient'
import type { Database } from '@/types/database.types'

type SaleStatus = Database['public']['Enums']['sale_status']

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ page?: string; perPage?: string; status?: string; currency?: string }> }) {
	const { page = '1', perPage = '20', status = '', currency = '', customers = '' } = await searchParams as {
		page?: string
		perPage?: string
		status?: string
		currency?: string
		customers?: string
	}
	const pageNum = parseInt(page || '1', 10) || 1
	const perPageNum = parseInt(perPage || '20', 10) || 20

	const supabase = await createClient()
	const customerIds = customers ? customers.split(',').filter(Boolean) : []

	const { data: customerOptions } = await supabase
		.from('customer_profile')
		.select('id, full_name, dni')
		.order('full_name', { ascending: true })

	const start = (pageNum - 1) * perPageNum
	const end = start + perPageNum - 1

	let query = supabase
		.from('sale')
		.select('id, created_at, final_total_usd, currency_paid, status, customer_profile(full_name)', { count: 'exact' })

	if (status) {
		query = query.eq('status', status as SaleStatus)
	}

	if (currency) {
		query = query.eq('currency_paid', currency)
	}

	if (customerIds.length > 0) {
		query = query.in('customer_profile_id', customerIds)
	}

	const { data: sales, error, count } = await query
		.order('created_at', { ascending: false })
		.range(start, end)

	if (error) {
		logger.error('SalesPage', 'Error al cargar ventas', { error: error.message })
		throw new Error(error.message)
	}

	const total = count ?? undefined

	return (
		<div className="p-6 lg:p-8">
			<SalesHubClient
				sales={(sales as any) ?? []}
				customers={(customerOptions ?? []).map((customer) => ({
					id: customer.id,
					name: `${customer.full_name} · ${customer.dni}`,
				}))}
				pagination={{ page: pageNum, perPage: perPageNum, total }}
			/>
		</div>
	)
}
