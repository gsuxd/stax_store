import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, AlertTriangle, Trash2 } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { deleteAccount } from "@/actions/profile"

const ADMIN_ROLES = new Set(["admin", "superadmin"])

type DeleteAccountPageProps = {
	searchParams: Promise<{
		message?: string | string[]
		error?: string | string[]
	}>
}

export default async function DeleteAccountPage({ searchParams }: DeleteAccountPageProps) {
	const resolvedSearchParams = await searchParams
	const message = Array.isArray(resolvedSearchParams.message) ? resolvedSearchParams.message[0] : resolvedSearchParams.message
	const error = Array.isArray(resolvedSearchParams.error) ? resolvedSearchParams.error[0] : resolvedSearchParams.error
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		redirect("/login")
	}

	const { data: adminProfile } = await supabase
		.from("admin_profile")
		.select("role")
		.eq("id", user.id)
		.maybeSingle()

	if (adminProfile && ADMIN_ROLES.has(adminProfile.role)) {
		redirect("/admin")
	}

	return (
		<section className="mx-auto w-full max-w-3xl px-5 py-8">
			<div className="rounded-[28px] border border-white/70 bg-white/92 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur sm:p-8">
				<Link href="/profile" className="inline-flex items-center gap-2 text-sm font-semibold text-[#4a4a4a] transition hover:text-(--primary)">
					<ArrowLeft className="h-4 w-4" />
					Volver al perfil
				</Link>

				<div className="mt-6 max-w-2xl space-y-3">
					{message || error ? (
						<div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${error ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
							{error ?? message}
						</div>
					) : null}
					<p className="inline-flex items-center gap-2 rounded-full bg-[#fff1f2] px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[#be123c]">
						<AlertTriangle className="h-3.5 w-3.5" />
						Eliminar cuenta
					</p>
					<h1 style={{ fontFamily: "var(--font-display)" }} className="text-3xl font-black tracking-[-0.04em] text-[#111827] sm:text-4xl">
						Esta acción no se puede deshacer
					</h1>
					<p className="max-w-2xl text-sm leading-6 text-[#4a4a4a] sm:text-base">
						Al eliminar tu cuenta se borrará tu acceso y el perfil de cliente asociado.
					</p>
				</div>

				<div className="mt-8 rounded-3xl border border-[#fecdd3] bg-[#fff1f2] p-5 text-sm leading-6 text-[#9f1239]">
					<p className="font-semibold">Antes de continuar</p>
					<p className="mt-2">Escribe ELIMINAR en el campo de confirmación para habilitar el botón final.</p>
				</div>

				<form action={deleteAccount} className="mt-6 grid gap-5">
					<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
						<span>Confirmación</span>
						<div className="flex items-center gap-2 rounded-2xl border border-[#fda4af] bg-white px-4 py-3 focus-within:border-[#be123c]">
							<Trash2 className="h-4 w-4 text-[#be123c]" />
							<input name="confirmation" className="w-full bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#9ca3af]" placeholder="ELIMINAR" required />
						</div>
					</label>

					<div className="flex flex-col gap-3 sm:flex-row">
						<button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#be123c] px-5 text-sm font-semibold text-white transition duration-200 hover:bg-[#9f1239]">
							<Trash2 className="h-4 w-4" />
							Eliminar cuenta
						</button>
						<Link href="/profile" className="inline-flex h-11 items-center justify-center rounded-2xl border border-[#d3d3d3] bg-white px-5 text-sm font-semibold text-[#4a4a4a] transition duration-200 hover:border-[#0047ab] hover:text-[#0047ab]">
							Cancelar
						</Link>
					</div>
				</form>
			</div>
		</section>
	)
}