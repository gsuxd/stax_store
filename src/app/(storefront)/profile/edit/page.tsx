import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, BadgeCheck, Mail, MapPin, Phone, Save, UserRound } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { updateCustomerProfile } from "@/actions/profile"

const ADMIN_ROLES = new Set(["admin", "superadmin"])

type EditProfilePageProps = {
	searchParams: Promise<{
		message?: string | string[]
		error?: string | string[]
	}>
}

export default async function EditProfilePage({ searchParams }: EditProfilePageProps) {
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

	const { data: customerProfile } = await supabase
		.from("customer_profile")
		.select("full_name, dni, phone_number, shipping_address")
		.eq("id", user.id)
		.maybeSingle()

	const fullName = customerProfile?.full_name ?? (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "")
	const dni = customerProfile?.dni ?? (typeof user.user_metadata?.dni === "string" ? user.user_metadata.dni : "")
	const phoneNumber = customerProfile?.phone_number ?? (typeof user.user_metadata?.phone_number === "string" ? user.user_metadata.phone_number : "")
	const shippingAddress = customerProfile?.shipping_address ?? (typeof user.user_metadata?.shipping_address === "string" ? user.user_metadata.shipping_address : "")

	return (
		<section className="mx-auto w-full max-w-4xl px-5 py-8">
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
						<UserRound className="h-3.5 w-3.5" />
						Actualizar datos
					</p>
					<h1 style={{ fontFamily: "var(--font-display)" }} className="text-3xl font-black tracking-[-0.04em] text-[#111827] sm:text-4xl">
						Edita tu información de cuenta
					</h1>
					<p className="max-w-2xl text-sm leading-6 text-[#4a4a4a] sm:text-base">
						Mantén tu perfil de cliente al día para pedidos, envíos y soporte.
					</p>
				</div>

				<form action={updateCustomerProfile} className="mt-8 grid gap-5">
					<div className="grid gap-5 md:grid-cols-2">
						<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
							<span>Nombre completo</span>
							<div className="flex items-center gap-2 rounded-2xl border border-[#d8dee8] bg-white px-4 py-3 focus-within:border-(--primary)">
								<BadgeCheck className="h-4 w-4 text-(--primary)" />
								<input name="full_name" defaultValue={fullName} className="w-full bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#9ca3af]" placeholder="Tu nombre y apellido" required />
							</div>
						</label>
						<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
							<span>DNI / RIF</span>
							<div className="flex items-center gap-2 rounded-2xl border border-[#d8dee8] bg-white px-4 py-3 focus-within:border-(--primary)">
								<UserRound className="h-4 w-4 text-(--primary)" />
								<input name="dni" defaultValue={dni} className="w-full bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#9ca3af]" placeholder="Tu documento" required />
							</div>
						</label>
						<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
							<span>Teléfono</span>
							<div className="flex items-center gap-2 rounded-2xl border border-[#d8dee8] bg-white px-4 py-3 focus-within:border-(--primary)">
								<Phone className="h-4 w-4 text-(--primary)" />
								<input name="phone_number" defaultValue={phoneNumber} className="w-full bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#9ca3af]" placeholder="Opcional" />
							</div>
						</label>
						<label className="grid gap-2 text-sm font-semibold text-[#1c1c1c]">
							<span>Dirección de envío</span>
							<div className="flex items-start gap-2 rounded-2xl border border-[#d8dee8] bg-white px-4 py-3 focus-within:border-(--primary)">
								<MapPin className="mt-0.5 h-4 w-4 text-(--primary)" />
								<textarea name="shipping_address" defaultValue={shippingAddress} className="min-h-24 w-full resize-y bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#9ca3af]" placeholder="Opcional" />
							</div>
						</label>
					</div>

					<div className="flex flex-col gap-3 sm:flex-row">
						<button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-(--primary) px-5 text-sm font-semibold text-white transition duration-200 hover:bg-(--primary-dark)">
							<Save className="h-4 w-4" />
							Guardar cambios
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