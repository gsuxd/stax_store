'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createBrowserClient } from '@supabase/ssr'
import Modal from '@/components/ui/Modal'
import { brandSchema, type BrandFormValues } from '@/lib/validations/admin'
import { z } from 'zod'
import type { Database } from '@/types/database.types'

type BrandRow = Database['public']['Tables']['brand']['Row']

type BrandOption = {
	id: string
	name: string
}

type BrandModalProps = {
	isOpen: boolean
	onClose: () => void
	onSuccess?: (newBrand?: BrandOption) => void
  initialData?: Pick<BrandRow, 'id' | 'name' | 'slug' | 'primary_color' | 'logo_url' | 'is_active' | 'show_in_storefront'> | null
}

function slugify(value: string) {
	return value
		.toLowerCase()
		.trim()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9\s-]/g, '')
		.replace(/\s+/g, '-')
		.replace(/-+/g, '-')
}

export default function BrandModal({ isOpen, onClose, onSuccess, initialData = null }: BrandModalProps) {
	const router = useRouter()
	const isSlugManuallyEdited = useRef(false)
	const isEditing = Boolean(initialData?.id)

	const [logoFile, setLogoFile] = useState<File | null>(null)
	const [logoInputKey, setLogoInputKey] = useState(0)

	const supabase = createBrowserClient<Database>(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
	)

	const {
		register,
		handleSubmit,
		setValue,
		watch,
		reset,
		setError,
		clearErrors,
		formState: { errors, isSubmitting },
	} = useForm<z.input<typeof brandSchema>, unknown, BrandFormValues>({
		resolver: zodResolver(brandSchema),
		defaultValues: {
			name: '',
			slug: '',
			primary_color: '#0047AB',
			is_active: true,
		},
	})

  const primaryColor = watch('primary_color')
  const isActive = watch('is_active')
  const showInStorefront = watch('show_in_storefront')

	useEffect(() => {
		if (initialData) {
      reset({
        name: initialData.name,
        slug: initialData.slug,
        primary_color: initialData.primary_color ?? '#0047AB',
        is_active: initialData.is_active ?? true,
        show_in_storefront: initialData.show_in_storefront ?? false,
      })
			isSlugManuallyEdited.current = true
		} else {
        reset({
          name: '',
          slug: '',
          primary_color: '#0047AB',
          is_active: true,
          show_in_storefront: false,
        })
			isSlugManuallyEdited.current = false
		}
		setLogoFile(null)
		setLogoInputKey((prev) => prev + 1)
		clearErrors()
	}, [initialData, reset, clearErrors, isOpen])

	const handleClose = () => {
		if (isSubmitting) return
		onClose()
	}

	const handleNameChange = (value: string) => {
		setValue('name', value, { shouldValidate: true })
		if (!isSlugManuallyEdited.current) {
			setValue('slug', slugify(value), { shouldValidate: true })
		}
	}

	const handleSlugChange = (value: string) => {
		isSlugManuallyEdited.current = true
		setValue('slug', slugify(value), { shouldValidate: true })
	}

	const onSubmit = async (values: BrandFormValues) => {
		try {
			let publicUrl = initialData?.logo_url

			if (!isEditing && !logoFile) {
				setError('logo', { type: 'manual', message: 'Debes seleccionar un logo para la marca.' })
				return
			}

			if (logoFile) {
				const fileExtension = logoFile.name.split('.').pop()?.toLowerCase() ?? 'png'
				const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`

				const { error: uploadError } = await supabase.storage
					.from('brand_logos')
					.upload(fileName, logoFile, { upsert: false })

				if (uploadError) throw new Error(`No se pudo subir el logo: ${uploadError.message}`)

				const { data: publicUrlData } = supabase.storage.from('brand_logos').getPublicUrl(fileName)
				publicUrl = publicUrlData.publicUrl
			}

      const brandData = {
        name: values.name,
        slug: values.slug,
        primary_color: values.primary_color,
        is_active: values.is_active,
        show_in_storefront: values.show_in_storefront,
        logo_url: publicUrl,
      }

			if (isEditing && initialData?.id) {
				const { error: updateError } = await supabase
					.from('brand')
					.update(brandData)
					.eq('id', initialData.id)

				if (updateError) throw new Error(`No se pudo actualizar la marca: ${updateError.message}`)

				if (onSuccess) onSuccess()
				router.refresh()
				handleClose()
				return
			}

			const { data: createdBrand, error: insertError } = await supabase
				.from('brand')
				.insert(brandData)
				.select('id, name')
				.single()

			if (insertError || !createdBrand) {
				throw new Error(`No se pudo crear la marca: ${insertError?.message ?? 'Error desconocido'}`)
			}

			if (onSuccess) onSuccess(createdBrand)
			router.refresh()
			handleClose()
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Ocurrió un error inesperado.'
			setError('root.serverError', { type: 'server', message })
		}
	}

	return (
		<Modal isOpen={isOpen} onClose={handleClose} title={isEditing ? 'Editar Marca' : 'Nueva Marca'}>
			{errors.root?.serverError?.message && (
				<div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
					{errors.root.serverError.message}
				</div>
			)}

			<form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
				<div className="space-y-2">
					<label htmlFor="brand-name" className="text-sm font-semibold text-[#1C1C1C]">
						Nombre de Marca
					</label>
					<input
						id="brand-name"
						type="text"
						{...register('name')}
						onChange={(e) => handleNameChange(e.target.value)}
						className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
						placeholder="Ej: Stax Beauty"
					/>
					{errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
				</div>

				<div className="space-y-2">
					<label htmlFor="brand-slug" className="text-sm font-semibold text-[#1C1C1C]">
						Slug
					</label>
					<input
						id="brand-slug"
						type="text"
						{...register('slug')}
						onChange={(e) => handleSlugChange(e.target.value)}
						className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
						placeholder="stax-beauty"
					/>
					{errors.slug && <p className="text-xs text-red-600 mt-1">{errors.slug.message}</p>}
				</div>

				<div className="space-y-2">
					<label htmlFor="primary-color" className="text-sm font-semibold text-[#1C1C1C]">
						Color Primario
					</label>
					<div className="flex items-center gap-3 rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 py-2 transition duration-200 focus-within:border-[#0047AB] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0047AB]/20">
						<input
							id="primary-color"
							type="color"
							value={primaryColor}
							onChange={(e) => setValue('primary_color', e.target.value, { shouldValidate: true })}
							className="h-8 w-10 cursor-pointer rounded-lg border border-[#D3D3D3] bg-white p-1 transition duration-200 hover:border-[#0047AB]"
						/>
						<span className="text-sm font-semibold text-[#4A4A4A]">{primaryColor?.toUpperCase()}</span>
					</div>
					{errors.primary_color && <p className="text-xs text-red-600 mt-1">{errors.primary_color.message}</p>}
				</div>

            <div className="space-y-3 rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#1C1C1C]">Estado</p>
                  <p className="text-xs text-[#6b7280]">Marca activa y visible</p>
                </div>
                <button
                  type="button"
                  onClick={() => setValue('is_active', !isActive, { shouldValidate: true })}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition duration-200 ${isActive ? 'bg-[#0047AB]' : 'bg-slate-200'}`}
                >
                  <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition duration-200 ${isActive ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#1C1C1C]">Mostrar en Storefront</p>
                  <p className="text-xs text-[#6b7280]">Aparece en la sección de marcas destacadas</p>
                </div>
                <button
                  type="button"
                  onClick={() => setValue('show_in_storefront', !showInStorefront, { shouldValidate: true })}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition duration-200 ${showInStorefront ? 'bg-[#0047AB]' : 'bg-slate-200'}`}
                >
                  <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition duration-200 ${showInStorefront ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>

            <div className="space-y-2">
					<label htmlFor="brand-logo" className="text-sm font-semibold text-[#1C1C1C]">
						Logo
					</label>
					<input
						key={logoInputKey}
						id="brand-logo"
						type="file"
						accept="image/*"
						onChange={(e) => {
							const file = e.target.files?.[0] ?? null
							setLogoFile(file)
							if (file) clearErrors('logo')
						}}
						className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 pt-2.5 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20 file:mr-4 file:rounded-full file:border-0 file:bg-[#0047AB]/10 file:px-4 file:py-1 file:text-xs file:font-semibold file:text-[#0047AB] hover:file:bg-[#0047AB]/20"
					/>
					{errors.logo && <p className="text-xs text-red-600 mt-1">{String(errors.logo.message)}</p>}
					<p className="mt-2 text-xs leading-5 text-[#6b7280]">Sube un logo en JPG, PNG o WEBP para la marca.</p>
					{isEditing && !logoFile && initialData?.logo_url && (
						<p className="mt-1 text-xs text-[#0047AB]">Logo actual guardado (puedes subir otro para reemplazarlo).</p>
					)}
				</div>

				<div className="flex items-center gap-3 pt-1">
					<button
						type="submit"
						disabled={isSubmitting}
						className="inline-flex h-11 items-center justify-center rounded-xl bg-[#0047AB] px-5 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(0,71,171,0.24)] transition duration-200 hover:bg-[#191970] hover:shadow-[0_14px_28px_rgba(0,71,171,0.28)] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
					>
						{isSubmitting ? 'Guardando...' : isEditing ? 'Guardar cambios' : 'Crear marca'}
					</button>
					<button
						type="button"
						onClick={handleClose}
						className="inline-flex h-11 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white px-5 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:text-[#0047AB] hover:shadow-[0_10px_20px_rgba(0,71,171,0.08)] disabled:cursor-not-allowed disabled:border-[#e5e7eb] disabled:bg-[#f8fafc] disabled:text-slate-400"
					>
						Cancelar
					</button>
				</div>
			</form>
		</Modal>
	)
}