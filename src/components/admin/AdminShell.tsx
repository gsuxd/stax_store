'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'
import AdminNav from './AdminNav'

type AdminShellProps = {
	isSuperadmin: boolean
	signOutAction: () => Promise<void>
	children: React.ReactNode
}

function SidebarContent({ onNavigate, isSuperadmin }: { onNavigate?: () => void; isSuperadmin?: boolean }) {
	return (
		<div className="flex h-full flex-col gap-6">
			<div className="relative -mx-2 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
				<Link href="/admin" onClick={onNavigate} className="inline-block transition duration-200 hover:opacity-90">
					<Image src="/logo.png" alt="Shop Stax" width={110} height={34} className="h-8 w-auto brightness-0 invert" />
				</Link>
				<p className="mt-3 text-sm leading-6 text-white/75">
					Panel interno para gestión comercial, inventario y configuración.
				</p>
			</div>

			<AdminNav onNavigate={onNavigate} isSuperadmin={isSuperadmin} />

			<div className="relative mt-auto border-t border-white/15 pt-5 text-xs leading-5 text-white/55">
				<span className="absolute -top-px left-0 h-[2px] w-12 rounded-full bg-gradient-to-r from-[#87CEEB] to-white" aria-hidden="true" />
				Las acciones administrativas se restringen a usuarios con perfil en la tabla admin_profile.
			</div>
		</div>
	)
}

export default function AdminShell({ isSuperadmin, signOutAction, children }: AdminShellProps) {
	const [isOpen, setIsOpen] = useState(false)
	const closeDrawer = () => setIsOpen(false)

	// Cierra con Escape
	useEffect(() => {
		if (!isOpen) return
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') closeDrawer()
		}
		document.addEventListener('keydown', onKey)
		document.body.style.overflow = 'hidden'
		return () => {
			document.removeEventListener('keydown', onKey)
			document.body.style.overflow = ''
		}
	}, [isOpen])

	return (
		<div className="flex h-screen w-full overflow-hidden bg-[#f4f4f4]">
			{/* ── Sidebar desktop ──────────────────────────────────────── */}
			<aside className="relative hidden h-full w-72 shrink-0 flex-col overflow-hidden border-r border-[#D3D3D3] bg-gradient-to-br from-[#0047AB] via-[#191970] to-[#0b2a6b] text-white lg:flex">
				<span
					className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-[#87CEEB] opacity-40 blur-3xl"
					aria-hidden="true"
				/>
				<span
					className="pointer-events-none absolute -right-20 top-1/3 h-64 w-64 rounded-full bg-[#5BA3D0] opacity-35 blur-3xl"
					aria-hidden="true"
				/>
				<span
					className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-[#191970] opacity-50 blur-3xl"
					aria-hidden="true"
				/>
				<div className="relative flex-1 overflow-y-auto p-6">
					<SidebarContent isSuperadmin={isSuperadmin} />
				</div>
			</aside>

			{/* ── Drawer móvil ─────────────────────────────────────────── */}
			{isOpen ? (
				<div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú de navegación">
					<button
						type="button"
						aria-label="Cerrar menú"
						className="absolute inset-0 cursor-default bg-black/50 backdrop-blur-sm"
						onClick={closeDrawer}
					/>
<aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-hidden border-r border-[#D3D3D3] bg-gradient-to-br from-[#0047AB] via-[#191970] to-[#0b2a6b] text-white shadow-[0_24px_60px_rgba(17,24,39,0.18)]">
					<span
						className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-[#87CEEB] opacity-40 blur-3xl"
						aria-hidden="true"
					/>
					<span
						className="pointer-events-none absolute -right-20 top-1/3 h-64 w-64 rounded-full bg-[#5BA3D0] opacity-35 blur-3xl"
						aria-hidden="true"
					/>
					<div className="relative flex shrink-0 items-center justify-between border-b border-white/15 px-5 py-4">
						<Link href="/admin" onClick={closeDrawer} className="inline-block">
							<Image src="/logo.png" alt="Shop Stax" width={110} height={34} className="h-8 w-auto brightness-0 invert" />
						</Link>
						<button
							type="button"
							onClick={closeDrawer}
							aria-label="Cerrar menú"
							className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white/85 transition hover:border-white hover:text-white"
						>
							<X className="h-5 w-5" />
						</button>
					</div>
					<div className="relative flex-1 overflow-y-auto p-5">
						<SidebarContent onNavigate={closeDrawer} isSuperadmin={isSuperadmin} />
					</div>
				</aside>
				</div>
			) : null}

			{/* ── Columna principal ────────────────────────────────────── */}
			<div className="flex min-w-0 flex-1 flex-col overflow-hidden">
				<header className="flex h-16 min-h-16 shrink-0 items-center justify-between gap-3 border-b border-[#D3D3D3] bg-white px-4 sm:px-6">
					<div className="flex min-w-0 flex-1 items-center gap-3">
						<button
							type="button"
							onClick={() => setIsOpen(true)}
							aria-label="Abrir menú"
							aria-expanded={isOpen}
							className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white text-slate-600 transition hover:border-[#0047ab] hover:text-[#0047ab] focus:outline-none focus:ring-2 focus:ring-[#0047ab]/20 lg:hidden"
						>
							<Menu className="h-5 w-5" />
						</button>
						<div className="min-w-0">
							<p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400 sm:text-xs">
								Shop Stax
							</p>
							<div className="flex flex-wrap items-center gap-x-2 gap-y-1">
								<h1 className="truncate text-base font-semibold tracking-[-0.03em] text-slate-900 sm:text-lg">
									Shop Stax | Admin
								</h1>
								{isSuperadmin ? (
									<span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-700">
										Superadmin activo
									</span>
								) : null}
							</div>
						</div>
					</div>

					<form action={signOutAction} className="shrink-0">
						<button
							type="submit"
							className="inline-flex h-10 items-center justify-center rounded-2xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition duration-200 hover:border-slate-300 hover:bg-slate-50 hover:text-[#0047ab] hover:shadow-[0_10px_24px_rgba(15,23,42,0.05)] focus:outline-none focus:ring-2 focus:ring-[#0047ab]/20 focus:ring-offset-2 sm:h-11 sm:px-4 sm:text-sm"
						>
							<span className="hidden sm:inline">Cerrar Sesión</span>
							<span className="sm:hidden">Salir</span>
						</button>
					</form>
				</header>

				<main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
					<div key={typeof window !== 'undefined' ? window.location.pathname : undefined} className="stx-page-enter">
						{children}
					</div>
				</main>
			</div>
		</div>
	)
}