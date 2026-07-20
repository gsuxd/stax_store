'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
	LayoutDashboard,
	UserRound,
	Users,
	ShoppingBag,
	ShoppingCart,
	Package,
	Tag,
	Settings,
} from 'lucide-react'

const navigationItems = [
	{ href: '/admin',            label: 'Dashboard',     icon: LayoutDashboard, exact: true  },
	{ href: '/admin/profile',    label: 'Mi perfil',     icon: UserRound,       exact: false },
	{ href: '/admin/users',      label: 'Usuarios',      icon: Users,           exact: false },
	{ href: '/admin/sales',      label: 'Ventas',        icon: ShoppingBag,     exact: false },
	{ href: '/admin/saved-carts',label: 'Carritos',      icon: ShoppingCart,    exact: false },
	{ href: '/admin/inventory',  label: 'Inventario',    icon: Package,         exact: false },
	{ href: '/admin/promotions', label: 'Promociones',   icon: Tag,             exact: false },
	{ href: '/admin/settings',   label: 'Configuración', icon: Settings,        exact: false },
]

type AdminNavProps = {
	onNavigate?: () => void
}

export default function AdminNav({ onNavigate }: AdminNavProps = {}) {
	const pathname = usePathname()

	return (
		<nav>
			<p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Navegación</p>
			<ul className="mt-4 space-y-1">
				{navigationItems.map((item) => {
					const isActive = item.exact
						? pathname === item.href
						: pathname.startsWith(item.href)

					const Icon = item.icon

					return (
						<li key={item.href}>
							<Link
								href={item.href}
								onClick={onNavigate}
								className={[
									'flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium transition duration-200',
									isActive
										? 'border-[#0047AB]/20 bg-[#eef6ff] text-[#0047AB] shadow-[0_10px_24px_rgba(0,71,171,0.08)]'
										: 'border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-50 hover:text-[#0047AB] hover:shadow-[0_10px_24px_rgba(15,23,42,0.04)]',
								].join(' ')}
							>
								<Icon
									size={18}
									className={isActive ? 'text-[#0047AB]' : 'text-slate-400'}
									aria-hidden="true"
								/>
								<span className="flex-1">{item.label}</span>
								{isActive && (
									<span className="h-2 w-2 rounded-full bg-[#0047AB]" aria-hidden="true" />
								)}
							</Link>
						</li>
					)
				})}
			</ul>
		</nav>
	)
}
