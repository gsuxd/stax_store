'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createBrowserClient } from '@supabase/ssr'
import Modal from '@/components/ui/Modal'
import { categorySchema, type CategoryFormValues } from '@/lib/validations/admin'
import { z } from 'zod'
import type { Database } from '@/types/database.types'

type CategoryOption = {
	id: string
	name: string
}

type CategoryRow = Database['public']['Tables']['category']['Row']

type CategoryModalProps = {
	isOpen: boolean
	onClose: () => void
	onSuccess: (newCategory?: CategoryOption) => void
	initialData?: Pick<CategoryRow, 'id' | 'name' | 'slug' | 'is_active' | 'is_featured'> | null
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

export default function CategoryModal({ isOpen, onClose, onSuccess, initialData = null }: CategoryModalProps) {
	const router = useRouter()
	const isSlugManuallyEdited = useRef(false)
	const isEditing = Boolean(initialData?.id)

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
	} = useForm<z.input<typeof categorySchema>, unknown, CategoryFormValues>({
		resolver: zodResolver(categorySchema),
		defaultValues: {
			name: '',
			slug: '',
			is_active: true,
			is_featured: false,
		},
	})

	const isActive = watch('is_active')
	const isFeatured = watch('is_featured')

	useEffect(() => {
		if (initialData) {
			reset({
				name: initialData.name,
				slug: initialData.slug,
				is_active: initialData.is_active ?? true,
				is_featured: initialData.is_featured ?? false,
			})
			isSlugManuallyEdited.current = true
		} else {
			reset({
				name: '',
				slug: '',
				is_active: true,
				is_featured: false,
			})
			isSlugManuallyEdited.current = false
		}
		clearErrors()
	}, [initialData, reset, clearErrors])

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

	const onSubmit = async (values: CategoryFormValues) => {
		try {
			if (isEditing && initialData?.id) {
				const { error: updateError } = await supabase
					.from('category')
					.update(values)
					.eq('id', initialData.id)

				if (updateError) throw new Error(`No se pudo actualizar la categoría: ${updateError.message}`)

				onSuccess()
				router.refresh()
				handleClose()
				return
			}

			const { data: createdCategory, error: insertError } = await supabase
				.from('category')
				.insert(values)
				.select('id, name')
				.single()

			if (insertError || !createdCategory) {
				throw new Error(`No se pudo crear la categoría: ${insertError?.message ?? 'Error desconocido'}`)
			}

			onSuccess(createdCategory)
			router.refresh()
			handleClose()
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Ocurrió un error inesperado.'
			setError('root.serverError', { type: 'server', message })
		}
	}

	return (
		<Modal isOpen={isOpen} onClose={handleClose} title={isEditing ? 'Editar Categoría' : 'Nueva Categoría'}>
			{errors.root?.serverError?.message && (
				<div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
					{errors.root.serverError.message}
				</div>
			)}

			<form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
				<div className="space-y-2">
					<label htmlFor="category-name" className="text-sm font-semibold text-[#1C1C1C]">
						Nombre de Categoría
					</label>
					<input
						id="category-name"
						type="text"
						{...register('name')}
						onChange={(e) => handleNameChange(e.target.value)}
						className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
						placeholder="Ej: Cuidado Capilar"
					/>
					{errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
				</div>

				<div className="space-y-2">
					<label htmlFor="category-slug" className="text-sm font-semibold text-[#1C1C1C]">
						Slug
					</label>
					<input
						id="category-slug"
						type="text"
						{...register('slug')}
						onChange={(e) => handleSlugChange(e.target.value)}
						className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
						placeholder="cuidado-capilar"
					/>
					{errors.slug && <p className="text-xs text-red-600 mt-1">{errors.slug.message}</p>}
				</div>

				<div className="space-y-3 rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
					<div className="flex items-center justify-between gap-3">
						<div>
							<p className="text-sm font-semibold text-[#1C1C1C]">Estado</p>
							<p className="text-xs text-[#6b7280]">Mostrar en el menú principal</p>
						</div>
						<button
							type="button"
							onClick={() => setValue('is_active', !isActive, { shouldValidate: true })}
							className={`relative inline-flex h-7 w-12 items-center rounded-full transition duration-200 ${isActive ? 'bg-[#0047AB]' : 'bg-slate-200'}`}
						>
							<span className={`inline-block h-5 w-5 transform rounded-full bg-white transition duration-200 ${isActive ? 'translate-x-6' : 'translate-x-1'}`} />
						</button>
					</div>

					<div className="flex items-center justify-between gap-3">
						<div>
							<p className="text-sm font-semibold text-[#1C1C1C]">Destacado</p>
							<p className="text-xs text-[#6b7280]">Destacar en el inicio</p>
						</div>
						<button
							type="button"
							onClick={() => setValue('is_featured', !isFeatured, { shouldValidate: true })}
							className={`relative inline-flex h-7 w-12 items-center rounded-full transition duration-200 ${isFeatured ? 'bg-[#0047AB]' : 'bg-slate-200'}`}
						>
							<span className={`inline-block h-5 w-5 transform rounded-full bg-white transition duration-200 ${isFeatured ? 'translate-x-6' : 'translate-x-1'}`} />
						</button>
					</div>
				</div>

				<div className="flex items-center gap-3 pt-1">
					<button
						type="submit"
						disabled={isSubmitting}
						className="inline-flex h-11 items-center justify-center rounded-xl bg-[#0047AB] px-5 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(0,71,171,0.24)] transition duration-200 hover:bg-[#191970] hover:shadow-[0_14px_28px_rgba(0,71,171,0.28)] disabled:cursor-not-allowed disabled:bg-slate-300"
					>
						{isSubmitting ? 'Guardando...' : isEditing ? 'Guardar cambios' : 'Crear categoría'}
					</button>
					<button
						type="button"
						onClick={handleClose}
						className="inline-flex h-11 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white px-5 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:text-[#0047AB]"
					>
						Cancelar
					</button>
				</div>
			</form>
		</Modal>
	)
}
