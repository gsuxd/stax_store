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

const hueStyles: Record<Hue, { bg: string; text: string; ring: string; accent: string; hover: string }> = {
	sky:     { bg: 'bg-sky-100',     text: 'text-sky-700',     ring: 'ring-sky-200/70',     accent: 'bg-sky-400',     hover: 'hover:bg-sky-500/15' },
	indigo:  { bg: 'bg-indigo-100',  text: 'text-indigo-700',  ring: 'ring-indigo-200/70',  accent: 'bg-indigo-400',  hover: 'hover:bg-indigo-500/15' },
	emerald: { bg: 'bg-emerald-100', text: 'text-emerald-700', ring: 'ring-emerald-200/70', accent: 'bg-emerald-400', hover: 'hover:bg-emerald-500/15' },
	amber:   { bg: 'bg-amber-100',   text: 'text-amber-700',   ring: 'ring-amber-200/70',   accent: 'bg-amber-400',   hover: 'hover:bg-amber-500/15' },
	rose:    { bg: 'bg-rose-100',    text: 'text-rose-700',    ring: 'ring-rose-200/70',    accent: 'bg-rose-400',    hover: 'hover:bg-rose-500/15' },
	teal:    { bg: 'bg-teal-100',    text: 'text-teal-700',    ring: 'ring-teal-200/70',    accent: 'bg-teal-400',    hover: 'hover:bg-teal-500/15' },
	violet:  { bg: 'bg-violet-100',  text: 'text-violet-700',  ring: 'ring-violet-200/70',  accent: 'bg-violet-400',  hover: 'hover:bg-violet-500/15' },
	slate:   { bg: 'bg-slate-100',   text: 'text-slate-700',   ring: 'ring-slate-200/70',   accent: 'bg-slate-300',   hover: 'hover:bg-slate-500/15' },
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
				<span className="h-1 w-6 rounded-full bg-gradient-to-r from-[#87CEEB] to-white" aria-hidden="true" />
				<p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/55">Navegación</p>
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
									'group relative flex items-center gap-3 overflow-hidden rounded-2xl border px-3 py-2.5 text-sm font-medium transition duration-200',
									isActive
										? 'border-white/30 bg-white/15 text-white shadow-[0_10px_28px_rgba(0,0,0,0.35)] backdrop-blur-sm'
										: `border-white/10 text-white/80 hover:border-white/25 hover:text-white hover:shadow-[0_10px_24px_rgba(0,0,0,0.25)] ${hue.hover}`,
								].join(' ')}
							>
								{!isActive && (
									<span
										className={`absolute left-0 top-1/2 h-7 w-1 -translate-y-1/2 rounded-r-full opacity-0 transition duration-200 group-hover:opacity-100 ${hue.accent}`}
										aria-hidden="true"
									/>
								)}
								<span
									className={[
										'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition',
										isActive
											? 'bg-white text-[#0047AB] ring-white/60 shadow-[0_4px_14px_rgba(255,255,255,0.25)]'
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
