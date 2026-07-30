import { createClient, createServiceClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { logger } from '@/lib/logger'
import AdminUsersClient from '@/components/admin/AdminUsersClient'

type SearchParams = Promise<{
	role?: string | string[]
	dni?: string | string[]
	name?: string | string[]
	message?: string | string[]
	error?: string | string[]
	page?: string | string[]
	perPage?: string | string[]
}>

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

function getFirst(value?: string | string[]) {
	return Array.isArray(value) ? value[0] : value ?? ''
}

async function fetchAllUsers() {
	const serviceClient = createServiceClient()
	const users: any[] = []
	let page = 1

	while (true) {
		const { data, error } = await serviceClient.auth.admin.listUsers({ page, perPage: 200 })
		if (error) {
			throw new Error(error.message)
		}

		users.push(...data.users)

		if (!data.nextPage || data.nextPage === page) {
			break
		}

		page = data.nextPage
	}

	return users
}

export default async function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
	const resolvedSearchParams = await searchParams
	const selectedRole = getFirst(resolvedSearchParams.role).toLowerCase()
	const dniFilter = getFirst(resolvedSearchParams.dni).toLowerCase()
	const nameFilter = getFirst(resolvedSearchParams.name).toLowerCase()
	const message = getFirst(resolvedSearchParams.message)
	const error = getFirst(resolvedSearchParams.error)
	const page = parseInt(getFirst(resolvedSearchParams.page) || '1', 10) || 1
	const perPage = parseInt(getFirst(resolvedSearchParams.perPage) || '20', 10) || 20

	const authClient = await createClient()
	const {
		data: { user },
	} = await authClient.auth.getUser()

	if (!user) {
		redirect('/login')
	}

	const { data: currentAdminProfile } = await authClient
		.from('admin_profile')
		.select('role')
		.eq('id', user.id)
		.maybeSingle()

  if (!currentAdminProfile || currentAdminProfile.role !== 'superadmin') {
    redirect('/admin/inventory')
  }

  const currentRole = currentAdminProfile.role as 'admin' | 'superadmin'
	const serviceClient = createServiceClient()
	// fetch paginated users from auth admin API
	const { data: listData, error: listError } = await serviceClient.auth.admin.listUsers({ page, perPage })
	if (listError) {
		logger.error('AdminUsersPage', 'Error al listar usuarios', { error: listError.message })
		throw new Error(listError.message)
	}
	const users = listData?.users ?? []

	const userIds = users.map((u) => u.id)
	const adminProfilesResult = await serviceClient.from('admin_profile').select('id, role').in('id', userIds)
	const customerProfilesResult = await serviceClient.from('customer_profile').select('id, dni, full_name, phone_number, shipping_address, created_at').in('id', userIds)

	const adminProfileMap = new Map((adminProfilesResult.data ?? []).map((profile) => [profile.id, profile]))
	const customerProfileMap = new Map((customerProfilesResult.data ?? []).map((profile) => [profile.id, profile]))

	const rows: AdminUserRow[] = users.map((authUser) => {
		const adminProfile = adminProfileMap.get(authUser.id)
		const customerProfile = customerProfileMap.get(authUser.id)
		const metadata = authUser.user_metadata as Record<string, unknown> | undefined
		const metadataName = typeof metadata?.full_name === 'string' ? metadata.full_name : ''
		const metadataDni = typeof metadata?.dni === 'string' ? metadata.dni : ''
		const role = (adminProfile?.role ?? 'customer') as AdminUserRow['role']

		return {
			id: authUser.id,
			email: authUser.email ?? 'Sin correo',
			fullName: customerProfile?.full_name ?? metadataName ?? authUser.email ?? 'Sin nombre',
			dni: customerProfile?.dni ?? metadataDni ?? '—',
			role,
			bannedUntil: (authUser as { banned_until?: string | null }).banned_until ?? null,
			createdAt: authUser.created_at,
			phoneNumber: customerProfile?.phone_number ?? (typeof metadata?.phone_number === 'string' ? metadata.phone_number : null),
			shippingAddress: customerProfile?.shipping_address ?? (typeof metadata?.shipping_address === 'string' ? metadata.shipping_address : null),
		}
	})

	const filteredRows = rows.filter((row) => {
		if (selectedRole && selectedRole !== 'all' && row.role !== selectedRole) {
			return false
		}

		if (dniFilter) {
			const haystack = row.dni.toLowerCase()
			if (!haystack.includes(dniFilter)) {
				return false
			}
		}

		if (nameFilter) {
			const haystack = `${row.fullName} ${row.email}`.toLowerCase()
			if (!haystack.includes(nameFilter)) {
				return false
			}
		}

		return true
	})

	// Note: summary counts are computed from this page's rows. For full totals consider a separate aggregated query.
	const totalCount = rows.length
	const customerCount = rows.filter((row) => row.role === 'customer').length
	const adminCount = rows.filter((row) => row.role === 'admin').length
	const superadminCount = rows.filter((row) => row.role === 'superadmin').length
	const bannedCount = rows.filter((row) => row.bannedUntil && new Date(row.bannedUntil) > new Date()).length

	const hasNext = Boolean(listData?.nextPage && listData.nextPage > page)
	const hasPrev = page > 1

	return (
		<AdminUsersClient
			rows={filteredRows}
			currentRole={currentRole}
			currentUserId={user.id}
			filters={{ role: selectedRole, dni: dniFilter, name: nameFilter }}
			feedback={{ message, error }}
			summary={{ totalCount, customerCount, adminCount, superadminCount, bannedCount }}
			pagination={{ page, perPage, hasNext, hasPrev }}
		/>
	)
}