import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, LockKeyhole, Shield, Save } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { updatePassword } from "@/actions/profile"

const ADMIN_ROLES = new Set(["admin", "superadmin"])

type ChangePasswordPageProps = {
	searchParams: Promise<{
		message?: string | string[]
		error?: string | string[]
	}>
}

export default async function ChangePasswordPage({ searchParams }: ChangePasswordPageProps) {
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
					<p className="inline-flex items-center gap-2 rounded-full bg-(--primary-light) px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-(--primary)">
						<LockKeyhole className="h-3.5 w-3.5" />
						Cambiar contraseña
					</p>
					<h1 style={{ fontFamily: "var(--font-display)" }} className="text-3xl font-black tracking-[-0.04em] text-[#111827] sm:text-4xl">
						Refuerza el acceso a tu cuenta
					</h1>
					<p className="max-w-2xl text-sm leading-6 text-[#4a4a4a] sm:text-base">
						Usa una contraseña nueva y segura. La sesión actual seguirá activa.
					</p>
				</div>

				<form action={updatePassword} className="mt-8 grid gap-5">
					<div className="grid gap-5 md:grid-cols-2">
						<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
							<span>Nueva contraseña</span>
							<div className="flex items-center gap-2 rounded-2xl border border-[#d8dee8] bg-white px-4 py-3 focus-within:border-(--primary)">
								<Shield className="h-4 w-4 text-(--primary)" />
								<input name="password" type="password" autoComplete="new-password" minLength={8} className="w-full bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#9ca3af]" placeholder="Mínimo 8 caracteres" required />
							</div>
						</label>
						<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
							<span>Confirmar contraseña</span>
							<div className="flex items-center gap-2 rounded-2xl border border-[#d8dee8] bg-white px-4 py-3 focus-within:border-(--primary)">
								<Shield className="h-4 w-4 text-(--primary)" />
								<input name="confirm_password" type="password" autoComplete="new-password" minLength={8} className="w-full bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#9ca3af]" placeholder="Repite la nueva contraseña" required />
							</div>
						</label>
					</div>

					<div className="flex flex-col gap-3 sm:flex-row">
						<button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-(--primary) px-5 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark)">
							<Save className="h-4 w-4" />
							Actualizar contraseña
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