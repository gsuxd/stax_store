import { createClient } from '@/lib/supabase/server'
import SalesHubClient from '@/components/admin/SalesHubClient'

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ page?: string; perPage?: string }> }) {
	const { page = '1', perPage = '20' } = await searchParams
	const pageNum = parseInt(page || '1', 10) || 1
	const perPageNum = parseInt(perPage || '20', 10) || 20

	const supabase = await createClient()

	const start = (pageNum - 1) * perPageNum
	const end = start + perPageNum - 1

	const { data: sales, error, count } = await supabase
		.from('sale')
		.select('id, created_at, final_total_usd, currency_paid, status, customer_profile(full_name)', { count: 'exact' })
		.order('created_at', { ascending: false })
		.range(start, end)

	if (error) throw new Error(error.message)

	const total = count ?? null

	return (
		<div className="p-6 lg:p-8">
			<SalesHubClient sales={(sales as any) ?? []} pagination={{ page: pageNum, perPage: perPageNum, total }} />
		</div>
	)
}
