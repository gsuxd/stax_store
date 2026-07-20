'use client'

import { useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Ban, Mail, MapPin, Search, Trash2, UserPlus, Users, X } from 'lucide-react'
import AdminHeader from '@/components/ui/AdminHeader'
import Modal from '@/components/ui/Modal'
import { bulkBanUsers, bulkDeleteUsers, createManagedUser } from '@/actions/admin-users'
import { useL2Auth } from '@/components/auth/L2AuthProvider'

type AdminUserRow = {
	id: string
	email: string
	fullName: string
	dni: string
	role: 'customer' | 'admin' | 'superadmin'
	bannedUntil: string | null
	createdAt: string
	phoneNumber: string | null
	shippingAddress: string | null
}

type AdminUsersClientProps = {
	rows: AdminUserRow[]
	currentRole: 'admin' | 'superadmin'
	currentUserId: string
	filters: {
		role: string
		dni: string
		name: string
	}
	feedback: {
		message: string
		error: string
	}
	summary: {
		totalCount: number
		customerCount: number
		adminCount: number
		superadminCount: number
		bannedCount: number
	}
	pagination?: {
		page: number
		perPage: number
		hasNext: boolean
		hasPrev: boolean
	}
}

function formatDate(value: string) {
	return new Intl.DateTimeFormat('es-VE', {
		dateStyle: 'medium',
		timeStyle: 'short',
	}).format(new Date(value))
}

export default function AdminUsersClient({ rows, currentRole, currentUserId, filters, feedback, summary, pagination }: AdminUsersClientProps) {
	const [selectedIds, setSelectedIds] = useState<string[]>([])
	const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
	const { requireL2 } = useL2Auth()

	const allVisibleSelected = rows.length > 0 && rows.every((row) => selectedIds.includes(row.id))
	const hasSelection = selectedIds.length > 0

	const canManageRole = (role: AdminUserRow['role']) => currentRole === 'superadmin' || role === 'customer'

	const toggleAllVisible = () => {
		setSelectedIds((current) => {
			if (rows.length === 0) {
				return []
			}

			if (rows.every((row) => current.includes(row.id))) {
				return current.filter((selectedId) => !rows.some((row) => row.id === selectedId))
			}

			return Array.from(new Set([...current, ...rows.map((row) => row.id)]))
		})
	}

	const pathname = usePathname()
	const searchParams = useSearchParams()

	const buildPageHref = (newPage: number, perPageOverride?: number) => {
		const params = new URLSearchParams(searchParams?.toString() || '')
		params.set('page', String(newPage))
		if (perPageOverride) params.set('perPage', String(perPageOverride))
		return `${pathname}?${params.toString()}`
	}

	const perPageOptions = [10, 20, 50, 100]

	const currentPage = (pagination?.page ?? parseInt(searchParams?.get('page') || '1', 10)) || 1
	const currentPerPage = (pagination?.perPage ?? parseInt(searchParams?.get('perPage') || '20', 10)) || 20

	const pageWindow = (size = 2) => {
		const pages: number[] = []
		for (let i = currentPage - size; i <= currentPage + size; i++) {
			if (i >= 1) pages.push(i)
		}
		return pages
	}

	const handleBulkBan = async (formData: FormData) => {
		if (!(await requireL2())) return
		await bulkBanUsers(formData)
	}

	const handleBulkDelete = async (formData: FormData) => {
		if (!(await requireL2())) return
		await bulkDeleteUsers(formData)
	}

	const handleCreateUser = async (formData: FormData) => {
		if (!(await requireL2())) return
		await createManagedUser(formData)
	}

	return (
		<div className="space-y-8">
			<section className="rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
				<div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
					<AdminHeader
						title="Gestión de usuarios"
						description="Filtra, crea, bloquea o elimina cuentas. Solo el superadmin puede crear o modificar administradores."
						section="Administración"
					/>

					<div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:max-w-105">
						{[
							{ label: 'Total', value: summary.totalCount },
							{ label: 'Clientes', value: summary.customerCount },
							{ label: 'Admins', value: summary.adminCount },
							{ label: 'Baneados', value: summary.bannedCount },
						].map((item) => (
							<div key={item.label} className="rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] px-4 py-3">
								<p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">{item.label}</p>
								<p style={{ fontFamily: 'var(--font-display)' }} className="mt-1 text-xl font-black tracking-[-0.03em] text-[#111827]">{item.value}</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{feedback.message || feedback.error ? (
				<div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${feedback.error ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
					{feedback.error || feedback.message}
				</div>
			) : null}
			<div className="gap-6 w-full">
				<section className="space-y-6 rounded-3xl border border-[#e5e7eb] bg-white p-4 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">

					<form method="get" className="grid gap-4 rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4 sm:grid-cols-2 lg:grid-cols-[180px_minmax(0,1fr)_minmax(0,1fr)_auto]">
						<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
							<span>Rol</span>
							<select name="role" defaultValue={filters.role || 'all'} className="h-11 rounded-2xl border border-[#d8dee8] bg-white px-3 text-sm text-[#111827] outline-none focus:border-(--primary)">
								<option value="all">Todos</option>
								<option value="customer">Cliente</option>
								<option value="admin">Admin</option>
								<option value="superadmin">Superadmin</option>
							</select>
						</label>
						<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
							<span>DNI</span>
							<div className="flex items-center gap-2 rounded-2xl border border-[#d8dee8] bg-white px-4 py-3 focus-within:border-(--primary)">
								<Search className="h-4 w-4 text-(--primary)" />
								<input name="dni" defaultValue={filters.dni} placeholder="Buscar por DNI" className="w-full bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#9ca3af]" />
							</div>
						</label>
						<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
							<span>Nombre</span>
							<div className="flex items-center gap-2 rounded-2xl border border-[#d8dee8] bg-white px-4 py-3 focus-within:border-(--primary)">
								<Users className="h-4 w-4 text-(--primary)" />
								<input name="name" defaultValue={filters.name} placeholder="Buscar por nombre o correo" className="w-full bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#9ca3af]" />
							</div>
						</label>
						<div className="flex items-end gap-3 sm:col-span-2 lg:col-span-1">
							<button type="submit" className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-(--primary) px-4 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark) sm:flex-none">
								<Search className="h-4 w-4" />
								Filtrar
							</button>
							<Link href="/admin/users" className="inline-flex h-11 flex-1 items-center justify-center rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition duration-200 hover:border-[#0047ab] hover:text-[#0047ab] sm:flex-none">
								Limpiar
							</Link>
						</div>
					</form>

					<div className="flex flex-wrap items-center justify-between gap-3">
						<button type="button" onClick={() => setIsCreateModalOpen(true)} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-(--primary) px-4 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark)">
							<UserPlus className="h-4 w-4" />
							Crear nuevo usuario
						</button>
						{hasSelection ? (
							<p className="text-sm font-medium text-[#4a4a4a]">{selectedIds.length} seleccionados</p>
						) : (
							<p className="text-sm text-[#8a8a8a]">Selecciona usuarios para ver acciones masivas.</p>
						)}
					</div>

					<form className="space-y-4">
						<input type="hidden" name="return_role" value={filters.role} />
						<input type="hidden" name="return_dni" value={filters.dni} />
						<input type="hidden" name="return_name" value={filters.name} />

						<div className="flex flex-wrap items-center gap-3 border-t border-[#e5e7eb] pt-3">
							{hasSelection ? (
								<>
									<p className="text-sm font-medium text-[#4a4a4a]">{selectedIds.length} seleccionados</p>
									<button type="button" onClick={() => setSelectedIds([])} className="inline-flex h-10 items-center justify-center rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition hover:border-[#0047ab] hover:text-[#0047ab]">
										<X className="h-4 w-4" />
										Limpiar selección
									</button>
									<button formAction={handleBulkBan} className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition duration-200 hover:border-[#be123c] hover:text-[#be123c]">
										<Ban className="h-4 w-4" />
										Banear seleccionados
									</button>
									<button formAction={handleBulkDelete} className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-[#fda4af] bg-white px-4 text-sm font-semibold text-[#be123c] transition duration-200 hover:border-[#be123c] hover:bg-[#fff1f2]">
										<Trash2 className="h-4 w-4" />
										Eliminar seleccionados
									</button>
								</>
							) : (
								<p className="text-sm text-[#8a8a8a]">Las acciones aparecerán al seleccionar usuarios.</p>
							)}
						</div>

						<div className="overflow-auto w-full rounded-2xl border border-[#e5e7eb] px-2">
							<table className="min-w-full w-full table-fixed divide-y divide-[#e5e7eb] text-left text-sm">
								<thead className="bg-[#f8fafc] text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
									<tr>
										<th className="px-4 py-3">
											<div className="flex items-center gap-3">
												<input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} className="h-4 w-4 rounded border-[#cbd5e1] text-(--primary) focus:ring-(--primary)" />
												<span>Sel.</span>
											</div>
										</th>
										<th className="px-4 py-3">Usuario</th>
										<th className="px-4 py-3">Rol</th>
										<th className="px-4 py-3">DNI</th>
										<th className="px-4 py-3">Estado</th>
										<th className="px-4 py-3">Contacto</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-[#e5e7eb] bg-white">
									{rows.length > 0 ? rows.map((row) => {
										const canSelect = canManageRole(row.role)
										const isBanned = !!row.bannedUntil && new Date(row.bannedUntil) > new Date()
										const isSelected = selectedIds.includes(row.id)

										return (
											<tr key={row.id} className={isSelected ? 'bg-[#eef6ff]/60' : canSelect ? '' : 'bg-[#fafafa]'}>
												<td className="px-4 py-4 align-top">
													<input name="selectedIds" type="checkbox" checked={isSelected} onChange={() => canSelect ? setSelectedIds((current) => current.includes(row.id) ? current.filter((selectedId) => selectedId !== row.id) : [...current, row.id]) : undefined} disabled={!canSelect || row.id === currentUserId} className="h-4 w-4 rounded border-[#cbd5e1] text-(--primary) focus:ring-(--primary) disabled:cursor-not-allowed disabled:opacity-40" />
												</td>
												<td className="px-4 py-4 align-top">
													<div className="space-y-1">
														<p className="font-semibold text-[#111827]">{row.fullName}</p>
														<p className="text-xs text-slate-500">{row.email}</p>
														{row.id === currentUserId ? <span className="inline-flex rounded-full bg-[#eef6ff] px-2 py-0.5 text-[11px] font-semibold text-[#0047ab]">Tu cuenta</span> : null}
													</div>
												</td>
												<td className="px-4 py-4 align-top">
													<span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${row.role === 'superadmin' ? 'bg-[#fef3c7] text-[#92400e]' : row.role === 'admin' ? 'bg-[#dbeafe] text-[#1d4ed8]' : 'bg-[#e0f2fe] text-[#0369a1]'}`}>
														{row.role === 'superadmin' ? 'Superadmin' : row.role === 'admin' ? 'Admin' : 'Cliente'}
													</span>
												</td>
												<td className="px-4 py-4 align-top text-[#111827]">{row.dni}</td>
												<td className="px-4 py-4 align-top">
													<div className="space-y-1">
														<span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${isBanned ? 'bg-[#fff1f2] text-[#be123c]' : 'bg-emerald-50 text-emerald-700'}`}>
															{isBanned ? 'Baneado' : 'Activo'}
														</span>
														<p className="text-xs text-slate-500">{isBanned ? `Hasta ${formatDate(row.bannedUntil as string)}` : `Creado ${formatDate(row.createdAt)}`}</p>
													</div>
												</td>
												<td className="px-4 py-4 align-top">
													<div className="space-y-1 text-[#111827]">
														<p className="flex items-center gap-2 text-sm font-medium"><Mail className="h-4 w-4 text-[#0047ab]" />{row.email}</p>
														{row.phoneNumber ? <p className="text-xs text-slate-500">Tel: {row.phoneNumber}</p> : null}
														{row.shippingAddress ? <p className="flex gap-2 text-xs text-slate-500"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0047ab]" />{row.shippingAddress}</p> : null}
													</div>
												</td>
											</tr>
										)
									}) : (
										<tr>
											<td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500">
												No hay usuarios que coincidan con el filtro actual.
											</td>
										</tr>
									)}
								</tbody>
							</table>
						</div>
					</form>
				</section>
			</div>

			<Modal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="Crear usuario">
				<form action={handleCreateUser} className="space-y-4">
					<input type="hidden" name="return_role" value={filters.role} />
					<input type="hidden" name="return_dni" value={filters.dni} />
					<input type="hidden" name="return_name" value={filters.name} />

					<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
						<span>Correo</span>
						<input name="email" type="email" className="h-11 rounded-2xl border border-[#d8dee8] bg-white px-4 text-sm text-[#111827] outline-none focus:border-(--primary)" placeholder="usuario@correo.com" required />
					</label>
					<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
						<span>Contraseña temporal</span>
						<input name="password" type="password" minLength={8} className="h-11 rounded-2xl border border-[#d8dee8] bg-white px-4 text-sm text-[#111827] outline-none focus:border-(--primary)" placeholder="Mínimo 8 caracteres" required />
					</label>
					<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
						<span>Nombre completo</span>
						<input name="full_name" className="h-11 rounded-2xl border border-[#d8dee8] bg-white px-4 text-sm text-[#111827] outline-none focus:border-(--primary)" placeholder="Nombre y apellido" required />
					</label>
					<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
						<span>DNI / RIF</span>
						<input name="dni" className="h-11 rounded-2xl border border-[#d8dee8] bg-white px-4 text-sm text-[#111827] outline-none focus:border-(--primary)" placeholder="Documento" required />
					</label>
					<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
						<span>Teléfono</span>
						<input name="phone_number" className="h-11 rounded-2xl border border-[#d8dee8] bg-white px-4 text-sm text-[#111827] outline-none focus:border-(--primary)" placeholder="Opcional" />
					</label>
					<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
						<span>Dirección de envío</span>
						<textarea name="shipping_address" className="min-h-24 rounded-2xl border border-[#d8dee8] bg-white px-4 py-3 text-sm text-[#111827] outline-none focus:border-(--primary)" placeholder="Opcional" />
					</label>
					<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
						<span>Rol</span>
						{currentRole === 'superadmin' ? (
							<select name="role" defaultValue="customer" className="h-11 rounded-2xl border border-[#d8dee8] bg-white px-3 text-sm text-[#111827] outline-none focus:border-(--primary)">
								<option value="customer">Cliente</option>
								<option value="admin">Admin</option>
							</select>
						) : (
							<>
								<input type="hidden" name="role" value="customer" />
								<div className="rounded-2xl border border-[#d8dee8] bg-[#f8fafc] px-4 py-3 text-sm text-[#4a4a4a]">Solo clientes</div>
							</>
						)}
					</label>

					<div className="flex items-center justify-end gap-3 pt-2">
						<button type="button" onClick={() => setIsCreateModalOpen(false)} className="inline-flex h-11 items-center justify-center rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition duration-200 hover:border-[#0047ab] hover:text-[#0047ab]">
							Cancelar
						</button>
						<button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-(--primary) px-4 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark)">
							<UserPlus className="h-4 w-4" />
							Crear usuario
						</button>
					</div>
				</form>
			</Modal>

			{/* Pagination controls (fuera del Modal) */}
			{pagination ? (
				<div className="mt-4 flex flex-col gap-3 rounded-3xl border border-[#e5e7eb] bg-white p-4 shadow-[0_8px_24px_rgba(17,24,39,0.04)] sm:flex-row sm:items-center sm:justify-between">
					<div className="flex flex-wrap items-center gap-3">
						<div className="text-sm text-slate-600">Página {currentPage}</div>
						<div className="flex flex-wrap items-center gap-2">
							{perPageOptions.map((opt) => (
								<Link key={opt} href={buildPageHref(1, opt)} className={`inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-xs sm:text-sm ${currentPerPage === opt ? 'bg-(--primary) text-white' : 'bg-white border border-[#d3d3d3] text-[#4a4a4a]'}`}>{opt}</Link>
							))}
						</div>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						{pagination.hasPrev ? <Link href={buildPageHref(currentPage - 1)} className="inline-flex items-center gap-2 rounded-2xl border border-[#d3d3d3] bg-white px-3 py-2 text-sm font-medium text-[#4a4a4a]">Anterior</Link> : <span className="inline-flex items-center gap-2 rounded-2xl border border-transparent px-3 py-2 text-sm text-slate-400">Anterior</span>}
						{pageWindow().map((p) => (
							<Link key={p} href={buildPageHref(p)} className={`inline-flex items-center justify-center w-9 h-9 rounded-full text-sm ${p === currentPage ? 'bg-(--primary) text-white' : 'bg-white border border-[#e5e7eb] text-[#4a4a4a]'}`}>{p}</Link>
						))}
						{pagination.hasNext ? <Link href={buildPageHref(currentPage + 1)} className="inline-flex items-center gap-2 rounded-2xl bg-(--primary) px-3 py-2 text-sm font-medium text-white">Siguiente</Link> : <span className="inline-flex items-center gap-2 rounded-2xl border border-transparent px-3 py-2 text-sm text-slate-400">Siguiente</span>}
					</div>
				</div>
			) : null}
		</div>
	)
}