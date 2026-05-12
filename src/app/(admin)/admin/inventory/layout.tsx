import type { ReactNode } from 'react'
import InventoryNav from './InventoryNav'

export default function InventoryLayout({ children }: { children: ReactNode }) {
	return (
		<div className="space-y-0 p-6 lg:p-8">
			<InventoryNav />
			<div className="pt-6">{children}</div>
		</div>
	)
}
