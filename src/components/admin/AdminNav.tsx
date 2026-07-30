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

type Hue = 'sky' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'teal' | 'violet' | 'slate'

const hueStyles: Record<Hue, { bg: string; text: string; ring: string }> = {
	sky:     { bg: 'bg-sky-50',     text: 'text-sky-700',     ring: 'ring-sky-200' },
	indigo:  { bg: 'bg-indigo-50',  text: 'text-indigo-700',  ring: 'ring-indigo-200' },
	emerald: { bg: 'bg-emerald-50', text: 'text-emerald-700', ring: 'ring-emerald-200' },
	amber:   { bg: 'bg-amber-50',   text: 'text-amber-700',   ring: 'ring-amber-200' },
	rose:    { bg: 'bg-rose-50',    text: 'text-rose-700',    ring: 'ring-rose-200' },
	teal:    { bg: 'bg-teal-50',    text: 'text-teal-700',    ring: 'ring-teal-200' },
	violet:  { bg: 'bg-violet-50',  text: 'text-violet-700',  ring: 'ring-violet-200' },
	slate:   { bg: 'bg-slate-100',  text: 'text-slate-700',   ring: 'ring-slate-200' },
}

const navigationItems = [
	{ href: '/admin',            label: 'Dashboard',     icon: LayoutDashboard, exact: true,  hue: 'sky'     },
	{ href: '/admin/profile',    label: 'Mi perfil',     icon: UserRound,       exact: false, hue: 'indigo'  },
	{ href: '/admin/users',      label: 'Usuarios',      icon: Users,           exact: false, hue: 'emerald' },
	{ href: '/admin/sales',      label: 'Ventas',        icon: ShoppingBag,     exact: false, hue: 'amber'   },
	{ href: '/admin/saved-carts',label: 'Carritos',      icon: ShoppingCart,    exact: false, hue: 'rose'    },
	{ href: '/admin/inventory',  label: 'Inventario',    icon: Package,         exact: false, hue: 'teal'    },
	{ href: '/admin/promotions', label: 'Promociones',   icon: Tag,             exact: false, hue: 'violet'  },
	{ href: '/admin/settings',   label: 'Configuración', icon: Settings,        exact: false, hue: 'slate'   },
]

type AdminNavProps = {
	onNavigate?: () => void
	isSuperadmin?: boolean
}

export default function AdminNav({ onNavigate, isSuperadmin = false }: AdminNavProps = {}) {
	const pathname = usePathname()

	const visibleItems = navigationItems.filter(
		(item) => item.href !== '/admin/users' || isSuperadmin
	)

	return (
		<nav>
			<div className="flex items-center gap-2">
				<span className="h-1 w-6 rounded-full bg-gradient-to-r from-[#0047AB] to-[#87CEEB]" aria-hidden="true" />
				<p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Navegación</p>
			</div>
			<ul className="stx-stagger mt-4 space-y-1.5">
				{visibleItems.map((item) => {
					const isActive = item.exact
						? pathname === item.href
						: pathname.startsWith(item.href)

					const Icon = item.icon
					const hue = hueStyles[item.hue as Hue]

					return (
						<li key={item.href}>
							<Link
								href={item.href}
								onClick={onNavigate}
								className={[
									'flex items-center gap-3 rounded-2xl border px-3 py-2.5 text-sm font-medium transition duration-200',
									isActive
										? 'border-[#0047AB]/40 bg-gradient-to-r from-[#0047AB] to-[#191970] text-white shadow-[0_10px_28px_rgba(0,71,171,0.35)]'
										: 'border-transparent text-slate-600 hover:border-slate-200 hover:bg-white hover:text-slate-900 hover:shadow-[0_10px_24px_rgba(15,23,42,0.04)]',
								].join(' ')}
							>
								<span
									className={[
										'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition',
										isActive
											? 'bg-white/15 text-white ring-white/30'
											: `${hue.bg} ${hue.text} ${hue.ring}`,
									].join(' ')}
								>
									<Icon size={18} aria-hidden="true" />
								</span>
								<span className="flex-1">{item.label}</span>
								{isActive && (
									<span className="stx-pulse-dot h-2 w-2 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.25)]" aria-hidden="true" />
								)}
							</Link>
						</li>
					)
				})}
			</ul>
		</nav>
	)
}
