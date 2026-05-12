import { createClient } from '@/lib/supabase/server'
import SalesHubClient from '@/components/admin/SalesHubClient'

export default async function SalesPage() {
	const supabase = await createClient()

	const { data: sales } = await supabase
		.from('sale')
		.select('id, created_at, final_total_usd, currency_paid, status, customer_profile(full_name)')
		.order('created_at', { ascending: false })

	return (
		<div className="p-6 lg:p-8">
			<SalesHubClient sales={(sales as any) ?? []} />
		</div>
	)
}
