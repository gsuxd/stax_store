'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const tabs = [
	{ label: 'Productos y Stock', href: '/admin/inventory' },
	{ label: 'Categorías',        href: '/admin/inventory/categories' },
	{ label: 'Marcas',            href: '/admin/inventory/brands' },
]

export default function InventoryNav() {
	const pathname = usePathname()

	return (
		<nav className="flex gap-1 border-b border-[#e5e7eb]">
			{tabs.map((tab) => {
				// Exact match for root tab, startsWith for sub-routes
				const isActive =
					tab.href === '/admin/inventory'
						? pathname === '/admin/inventory' || pathname.startsWith('/admin/inventory/new') || pathname.match(/^\/admin\/inventory\/[^/]+$/) !== null && !pathname.startsWith('/admin/inventory/categories') && !pathname.startsWith('/admin/inventory/brands')
						: pathname.startsWith(tab.href)

				return (
					<Link
						key={tab.href}
						href={tab.href}
						className={[
							'pb-3 px-1 text-sm font-medium transition-colors border-b-2 -mb-px',
							isActive
								? 'border-[#0047AB] text-[#0047AB]'
								: 'border-transparent text-slate-500 hover:text-slate-800',
						].join(' ')}
					>
						{tab.label}
					</Link>
				)
			})}
		</nav>
	)
}
