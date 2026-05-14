"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient, createServiceClient } from "@/lib/supabase/server"

function getField(formData: FormData, name: string) {
	return String(formData.get(name) ?? "").trim()
}

export async function updateCustomerProfile(formData: FormData) {
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		redirect("/login")
	}

	const fullName = getField(formData, "full_name")
	const dni = getField(formData, "dni")
	const phoneNumber = getField(formData, "phone_number")
	const shippingAddress = getField(formData, "shipping_address")

	if (!fullName || !dni) {
		redirect("/profile/edit?error=Completa tu nombre y DNI/RIF")
	}

	const { error: profileError } = await supabase.from("customer_profile").upsert({
		id: user.id,
		full_name: fullName,
		dni,
		phone_number: phoneNumber || null,
		shipping_address: shippingAddress || null,
	})

	if (profileError) {
		redirect(`/profile/edit?error=${encodeURIComponent(profileError.message)}`)
	}

	const { error: authError } = await supabase.auth.updateUser({
		data: {
			full_name: fullName,
			dni,
			phone_number: phoneNumber || null,
			shipping_address: shippingAddress || null,
		},
	})

	if (authError) {
		redirect(`/profile/edit?error=${encodeURIComponent(authError.message)}`)
	}

	revalidatePath("/profile")
	redirect("/profile?message=Datos actualizados correctamente")
}

export async function updatePassword(formData: FormData) {
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		redirect("/login")
	}

	const password = getField(formData, "password")
	const confirmPassword = getField(formData, "confirm_password")

	if (password.length < 8) {
		redirect("/profile/password?error=La contraseña debe tener al menos 8 caracteres")
	}

	if (password !== confirmPassword) {
		redirect("/profile/password?error=Las contraseñas no coinciden")
	}

	const { error } = await supabase.auth.updateUser({ password })

	if (error) {
		redirect(`/profile/password?error=${encodeURIComponent(error.message)}`)
	}

	revalidatePath("/profile")
	redirect("/profile?message=Contraseña actualizada correctamente")
}

export async function deleteAccount(formData: FormData) {
	const supabase = await createClient()
	const serviceClient = createServiceClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()

	if (!user) {
		redirect("/login")
	}

	const confirmation = getField(formData, "confirmation")
	if (confirmation !== "ELIMINAR") {
		redirect("/profile/delete?error=Escribe ELIMINAR para confirmar")
	}

	const { error: deleteError } = await serviceClient.auth.admin.deleteUser(user.id)

	if (deleteError) {
		redirect(`/profile/delete?error=${encodeURIComponent(deleteError.message)}`)
	}

	await supabase.auth.signOut()
	revalidatePath("/profile")
	redirect("/login?message=Cuenta eliminada correctamente")
}