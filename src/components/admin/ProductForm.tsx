'use client'

import { ChangeEvent, useEffect, useMemo, useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useForm, useFieldArray, Controller, type Control } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import BrandModal from '@/components/admin/BrandModal'
import CategoryModal from '@/components/admin/CategoryModal'
import MultiSelectSearch from '@/components/ui/MultiSelectSearch'
import { productSchema, type ProductFormValues } from '@/lib/validations/admin'
import type { Database } from '@/types/database.types'

type SelectOption = {
	id: string
	name: string
}

type ProductFormProps = {
	categories: SelectOption[]
	brands: SelectOption[]
}

const MAX_FILES = 7

function slugify(value: string) {
	return value
		.toLowerCase()
		.trim()
		.replace(/[\s\W-]+/g, '-')
		.replace(/^-+|-+$/g, '')
}

function InnerAttributeBuilder({ value, onChange }: { value: Record<string, string>; onChange: (val: Record<string, string>) => void }) {
	const [entries, setEntries] = useState<{ id: string; key: string; value: string }[]>(() => {
		return Object.entries(value || {}).map(([k, v]) => ({ id: Math.random().toString(), key: k, value: v as string }))
	})

	const notifyChange = (newEntries: typeof entries) => {
		const newRecord: Record<string, string> = {}
		newEntries.forEach((e) => {
			if (e.key.trim()) {
				newRecord[e.key.trim()] = e.value.trim()
			}
		})
		onChange(newRecord)
	}

	const handleAdd = () => {
		setEntries((prev) => [...prev, { id: Math.random().toString(), key: '', value: '' }])
	}

	const handleRemove = (idToRemove: string) => {
		const newEntries = entries.filter((e) => e.id !== idToRemove)
		setEntries(newEntries)
		notifyChange(newEntries)
	}

	const handleUpdate = (id: string, field: 'key' | 'value', newValue: string) => {
		const newEntries = entries.map((e) => (e.id === id ? { ...e, [field]: newValue } : e))
		setEntries(newEntries)
		notifyChange(newEntries)
	}

	return (
		<div className="col-span-2 sm:col-span-3 lg:col-span-6 space-y-2 mt-1 rounded-xl border border-dashed border-[#d3d3d3] bg-white p-3">
			<div className="flex items-center justify-between">
				<span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Atributos Dinámicos</span>
				<button
					type="button"
					onClick={handleAdd}
					className="text-[10px] font-semibold text-[#0047AB] hover:underline"
				>
					+ Atributo
				</button>
			</div>
			{entries.length > 0 && (
				<div className="space-y-2 mt-2">
					{entries.map((entry) => (
						<div key={entry.id} className="flex items-center gap-2">
							<input
								value={entry.key}
								onChange={(e) => handleUpdate(entry.id, 'key', e.target.value)}
								className="h-8 flex-1 rounded-lg border border-[#d3d3d3] bg-[#f8fafc] px-2 text-xs text-[#1C1C1C] outline-none focus:border-[#0047AB]"
								placeholder="Llave (Ej: Capacidad)"
							/>
							<input
								value={entry.value}
								onChange={(e) => handleUpdate(entry.id, 'value', e.target.value)}
								className="h-8 flex-1 rounded-lg border border-[#d3d3d3] bg-[#f8fafc] px-2 text-xs text-[#1C1C1C] outline-none focus:border-[#0047AB]"
								placeholder="Valor (Ej: 256GB)"
							/>
							<button
								type="button"
								onClick={() => handleRemove(entry.id)}
								className="flex h-8 w-8 shrink-0 items-center justify-center text-red-500 hover:text-red-700 font-bold"
							>
								✕
							</button>
						</div>
					))}
				</div>
			)}
		</div>
	)
}

function VariantAttributesBuilder({ control, index }: { control: Control<ProductFormValues>; index: number }) {
	return (
		<Controller
			control={control}
			name={`variants.${index}.attributes`}
			render={({ field }) => <InnerAttributeBuilder value={field.value || {}} onChange={field.onChange} />}
		/>
	)
}

export default function ProductForm({ categories, brands }: ProductFormProps) {
	const [categoryOptions, setCategoryOptions] = useState<SelectOption[]>(categories)
	const [brandOptions, setBrandOptions] = useState<SelectOption[]>(brands)
	const [selectedFiles, setSelectedFiles] = useState<File[]>([])
	const [isLoading, setIsLoading] = useState(false)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [successMessage, setSuccessMessage] = useState<string | null>(null)
	const [fileInputKey, setFileInputKey] = useState(0)
	const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)
	const [isBrandModalOpen, setIsBrandModalOpen] = useState(false)
	const router = useRouter()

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
		control,
		formState: { errors },
	} = useForm<z.input<typeof productSchema>, unknown, ProductFormValues>({
		resolver: zodResolver(productSchema),
		defaultValues: {
			categories: [],
			brand_id: '',
			variants: [{ name: 'Única', sku: '', size: '', color: '', stock: 0, price_adjustment: 0 }],
		},
	})

	const { fields, append, remove } = useFieldArray({
		control,
		name: 'variants',
	})

	const watchedCategories = watch('categories')
	const watchedBrandId = watch('brand_id')

	const previews = useMemo(
		() =>
			selectedFiles.map((file) => ({
				file,
				url: URL.createObjectURL(file),
			})),
		[selectedFiles]
	)

	useEffect(() => {
		return () => {
			previews.forEach((preview) => URL.revokeObjectURL(preview.url))
		}
	}, [previews])

	const resetFileSelection = () => {
		setSelectedFiles([])
		setFileInputKey((prev) => prev + 1)
	}

	const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
		const files = Array.from(event.target.files ?? [])

		if (files.length > MAX_FILES) {
			setErrorMessage(`Solo puedes seleccionar un máximo de ${MAX_FILES} imágenes.`)
			setSuccessMessage(null)
			resetFileSelection()
			return
		}

		setErrorMessage(null)
		setSelectedFiles(files)
	}

	const removeFileAtIndex = (indexToRemove: number) => {
		setSelectedFiles((prev) => prev.filter((_, index) => index !== indexToRemove))
	}

	const onCategoryCreated = (newCategory: SelectOption) => {
		setCategoryOptions((current) => [...current, newCategory])
		const currentCategories = watchedCategories || []
		if (!currentCategories.includes(newCategory.id)) {
			setValue('categories', [...currentCategories, newCategory.id], { shouldValidate: true })
		}
		router.refresh()
	}

	const onBrandCreated = (newBrand: SelectOption) => {
		setBrandOptions((current) => [...current, newBrand])
		setValue('brand_id', newBrand.id, { shouldValidate: true })
		router.refresh()
	}

	const onSubmit = async (values: ProductFormValues) => {
		setErrorMessage(null)
		setSuccessMessage(null)

		if (selectedFiles.length === 0) {
			setErrorMessage('Debes seleccionar al menos una imagen para el producto.')
			return
		}

		setIsLoading(true)

		try {
			const sanitizedName = slugify(values.name)
			const uploadedUrls: string[] = []

			for (const [index, file] of selectedFiles.entries()) {
				const fileExtension = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
				const fileName = `${Date.now()}-${index + 1}-${sanitizedName}.${fileExtension}`

				const { error: uploadError } = await supabase.storage
					.from('products')
					.upload(fileName, file, { upsert: false })

				if (uploadError) {
					throw new Error(`No se pudo subir una imagen: ${uploadError.message}`)
				}

				const {
					data: { publicUrl },
				} = supabase.storage.from('products').getPublicUrl(fileName)

				uploadedUrls.push(publicUrl)
			}

			if (uploadedUrls.length === 0) {
				throw new Error('No se pudo obtener ninguna imagen válida para el producto.')
			}

			const slugBase = slugify(values.name)
			const slug = `${slugBase}-${Date.now()}`

			const { data: insertedProduct, error: insertError } = await supabase
				.from('product')
				.insert({
					name: values.name,
					sku: values.sku,
					description: values.description,
					price_usd: values.price_usd,
					brand_id: values.brand_id,
					slug,
					image_url: uploadedUrls[0],
				})
				.select('id')
				.single()

			if (insertError) {
				throw new Error(`No se pudo crear el producto: ${insertError.message}`)
			}

			// Insertar galería (el resto de las imágenes)
			if (uploadedUrls.length > 1) {
				const galleryRows = uploadedUrls.slice(1).map((url) => ({
					product_id: insertedProduct.id,
					image_url: url,
				}))

				const { error: galleryError } = await supabase
					.from('product_image')
					.insert(galleryRows)

				if (galleryError) {
					throw new Error(`No se pudo guardar la galería: ${galleryError.message}`)
				}
			}

			// Insertar categorías
			const productCategoryRows = values.categories.map((categoryId) => ({
				product_id: insertedProduct.id,
				category_id: categoryId,
			}))

			const { error: categoryRelationError } = await supabase
				.from('product_category')
				.insert(productCategoryRows)

			if (categoryRelationError) {
				throw new Error(`No se pudo guardar la relación de categorías: ${categoryRelationError.message}`)
			}

			// Insertar variantes
			const variantRows = values.variants.map((variant) => ({
				product_id: insertedProduct.id,
				name: variant.name,
				sku: variant.sku,
				attributes: Object.keys(variant.attributes || {}).length > 0 ? variant.attributes : {},
				stock: variant.stock,
				price_adjustment: variant.price_adjustment,
			}))

			const { error: variantError } = await supabase
				.from('product_variant')
				.insert(variantRows)

			if (variantError) {
				throw new Error(`No se pudo guardar las variantes: ${variantError.message}`)
			}

			reset()
			resetFileSelection()
			router.refresh()
			setSuccessMessage('Producto creado correctamente.')
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Ocurrió un error inesperado al crear el producto.'
			setErrorMessage(message)
		} finally {
			setIsLoading(false)
		}
	}

	return (
		<section className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
			<CategoryModal
				isOpen={isCategoryModalOpen}
				onClose={() => setIsCategoryModalOpen(false)}
				onSuccess={(newCategory) => {
					onCategoryCreated(newCategory)
					setIsCategoryModalOpen(false)
				}}
			/>
			<BrandModal
				isOpen={isBrandModalOpen}
				onClose={() => setIsBrandModalOpen(false)}
				onSuccess={(newBrand) => {
					onBrandCreated(newBrand)
					setIsBrandModalOpen(false)
				}}
			/>

			<div className="space-y-2">
				<p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">Catálogo</p>
				<h2 style={{ fontFamily: 'var(--font-display)' }} className="text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl">
					Crear producto
				</h2>
				<p className="text-sm leading-6 text-[#4A4A4A]">Completa los campos para registrar un nuevo producto en el catálogo.</p>
			</div>

			{errorMessage ? (
				<div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{errorMessage}</div>
			) : null}

			{successMessage ? (
				<div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{successMessage}</div>
			) : null}

			<form onSubmit={handleSubmit(onSubmit)} className="mt-6 grid gap-5 md:grid-cols-2">
				<div className="space-y-2">
					<label htmlFor="name" className="text-sm font-semibold text-[#1C1C1C]">
						Nombre del Producto
					</label>
					<input
						id="name"
						{...register('name')}
						type="text"
						className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
						placeholder="Ej: Shampoo Hidratante"
					/>
					{errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
				</div>

				<div className="space-y-2">
					<label htmlFor="sku" className="text-sm font-semibold text-[#1C1C1C]">
						SKU
					</label>
					<input
						id="sku"
						{...register('sku')}
						type="text"
						className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
						placeholder="Ej: STX-SHAM-001"
					/>
					{errors.sku && <p className="mt-1 text-xs text-red-600">{errors.sku.message}</p>}
				</div>

				<div className="space-y-2">
					<label htmlFor="price_usd" className="text-sm font-semibold text-[#1C1C1C]">
						Precio en USD
					</label>
					<input
						id="price_usd"
						{...register('price_usd')}
						type="number"
						step="0.01"
						className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
						placeholder="0.00"
					/>
					{errors.price_usd && <p className="mt-1 text-xs text-red-600">{errors.price_usd.message}</p>}
				</div>

				<div className="space-y-3 md:col-span-2">
					<div className="flex items-center justify-between gap-3">
						<label className="text-sm font-semibold text-[#1C1C1C]">Categorías</label>
						<button
							type="button"
							onClick={() => setIsCategoryModalOpen(true)}
							className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#D3D3D3] bg-white text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB] hover:shadow-[0_10px_20px_rgba(0,71,171,0.08)]"
							aria-label="Crear categoría"
						>
							+
						</button>
					</div>
					
					<MultiSelectSearch
						options={categoryOptions}
						selectedIds={watchedCategories || []}
						onSelect={(newIds) => setValue('categories', newIds, { shouldValidate: true })}
						placeholder="Buscar categorías..."
					/>

					{errors.categories && <p className="mt-1 text-xs text-red-600">{errors.categories.message}</p>}
					<p className="text-xs leading-5 text-[#6b7280]">Selecciona una o varias categorías para asociarlas al producto.</p>
				</div>

				<div className="space-y-2">
					<label htmlFor="brand_id" className="text-sm font-semibold text-[#1C1C1C]">
						Marca
					</label>
					<div className="flex gap-2">
						<select
							id="brand_id"
							{...register('brand_id')}
							className="h-12 min-w-0 flex-1 rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
						>
							<option value="" disabled>
								Selecciona una marca
							</option>
							{brandOptions.map((brand) => (
								<option key={brand.id} value={brand.id}>
									{brand.name}
								</option>
							))}
						</select>
						<button
							type="button"
							onClick={() => setIsBrandModalOpen(true)}
							className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#D3D3D3] bg-white text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB] hover:shadow-[0_10px_20px_rgba(0,71,171,0.08)]"
							aria-label="Crear marca"
						>
							+
						</button>
					</div>
					{errors.brand_id && <p className="mt-1 text-xs text-red-600">{errors.brand_id.message}</p>}
				</div>

				<div className="space-y-2 md:col-span-2">
					<label htmlFor="description" className="text-sm font-semibold text-[#1C1C1C]">
						Descripción
					</label>
					<textarea
						id="description"
						{...register('description')}
						className="min-h-32 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 py-3 text-sm text-[#1C1C1C] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
						placeholder="Describe características, beneficios y uso recomendado del producto."
					/>
					{errors.description && <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>}
				</div>

				<div className="space-y-2 md:col-span-2">
					<label htmlFor="image" className="text-sm font-semibold text-[#1C1C1C]">
						Imágenes
					</label>
					<input
						key={fileInputKey}
						id="image"
						type="file"
						accept="image/*"
						multiple
						onChange={handleFileChange}
						className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
					/>
					<p className="mt-2 text-xs leading-5 text-[#6b7280]">Formatos recomendados: JPG, PNG o WEBP. Máximo 7 imágenes.</p>

					{previews.length > 0 ? (
						<div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
							{previews.map((preview, index) => (
								<div key={`${preview.file.name}-${index}`} className="relative rounded-2xl border border-[#D3D3D3] bg-white p-2">
									<Image
										src={preview.url}
										alt={`Vista previa ${index + 1}`}
										width={400}
										height={280}
										unoptimized
										className="h-28 w-full rounded-xl object-cover"
									/>
									<button
										type="button"
										onClick={() => removeFileAtIndex(index)}
										className="absolute right-3 top-3 inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#D3D3D3] bg-white text-sm font-semibold text-[#4A4A4A] transition hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
										aria-label={`Eliminar imagen ${index + 1}`}
									>
										X
									</button>
								</div>
							))}
						</div>
					) : null}
				</div>

				<div className="space-y-4 md:col-span-2">
					<div className="flex items-center justify-between">
						<div>
							<h3 className="text-base font-bold text-[#1C1C1C]">Variantes de Inventario</h3>
							<p className="text-xs text-[#6b7280]">Configura las diferentes opciones y existencias de este producto.</p>
						</div>
						<button
							type="button"
							onClick={() => append({ name: '', sku: '', attributes: {}, stock: 0, price_adjustment: 0 })}
							className="inline-flex h-9 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white px-3 text-xs font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
						>
							+ Agregar Variante
						</button>
					</div>

					<div className="space-y-3">
						{fields.map((field, index) => (
							<div key={field.id} className="relative rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4 pt-5">
								{index > 0 && (
									<button
										type="button"
										onClick={() => remove(index)}
										className="absolute right-3 top-3 text-red-500 hover:text-red-700 transition"
										aria-label="Eliminar variante"
									>
										<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
											<path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
										</svg>
									</button>
								)}
								
								<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
									<div className="space-y-1">
										<label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Nombre</label>
										<input
											{...register(`variants.${index}.name`)}
											className="h-10 w-full rounded-xl border border-[#d3d3d3] bg-white px-3 text-xs text-[#1C1C1C] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:ring-1 focus:ring-[#0047AB]/20"
											placeholder="Ej: Único"
										/>
										{errors.variants?.[index]?.name && <p className="text-[10px] text-red-600">{errors.variants[index]?.name?.message}</p>}
									</div>
									<div className="space-y-1">
										<label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">SKU</label>
										<input
											{...register(`variants.${index}.sku`)}
											className="h-10 w-full rounded-xl border border-[#d3d3d3] bg-white px-3 text-xs text-[#1C1C1C] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:ring-1 focus:ring-[#0047AB]/20"
											placeholder="STX-001"
										/>
										{errors.variants?.[index]?.sku && <p className="text-[10px] text-red-600">{errors.variants[index]?.sku?.message}</p>}
									</div>
									<div className="space-y-1">
										<label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Aj. Precio ($)</label>
										<input
											type="number"
											step="0.01"
											{...register(`variants.${index}.price_adjustment`)}
											className="h-10 w-full rounded-xl border border-[#d3d3d3] bg-white px-3 text-xs text-[#1C1C1C] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:ring-1 focus:ring-[#0047AB]/20"
											placeholder="0"
										/>
									</div>
									<div className="space-y-1">
										<label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Stock</label>
										<input
											type="number"
											{...register(`variants.${index}.stock`)}
											className="h-10 w-full rounded-xl border border-[#d3d3d3] bg-white px-3 text-xs text-[#1C1C1C] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:ring-1 focus:ring-[#0047AB]/20"
											placeholder="0"
										/>
										{errors.variants?.[index]?.stock && <p className="text-[10px] text-red-600">{errors.variants[index]?.stock?.message}</p>}
									</div>
									
									<VariantAttributesBuilder control={control} index={index} />
								</div>
							</div>
						))}
					</div>
					{errors.variants?.root && <p className="mt-1 text-xs text-red-600">{errors.variants.root.message}</p>}
				</div>

				<div className="md:col-span-2 flex items-center gap-3 pt-1">
					<button
						type="submit"
						disabled={isLoading}
						className="inline-flex h-11 items-center justify-center rounded-xl bg-[#0047AB] px-5 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(0,71,171,0.24)] transition duration-200 hover:bg-[#191970] hover:shadow-[0_14px_28px_rgba(0,71,171,0.28)] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none"
					>
						{isLoading ? 'Guardando...' : 'Crear producto'}
					</button>

					<button
						type="button"
						disabled={isLoading}
						onClick={() => {
							setErrorMessage(null)
							setSuccessMessage(null)
							reset()
							resetFileSelection()
						}}
						className="inline-flex h-11 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white px-5 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB] hover:shadow-[0_10px_20px_rgba(0,71,171,0.08)] disabled:cursor-not-allowed disabled:border-[#e5e7eb] disabled:bg-[#f8fafc] disabled:text-slate-400"
					>
						Limpiar
					</button>
				</div>
			</form>
		</section>
	)
}