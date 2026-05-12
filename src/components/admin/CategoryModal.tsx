'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { createBrowserClient } from '@supabase/ssr'
import Modal from '@/components/ui/Modal'
import type { Database } from '@/types/database.types'

type CategoryOption = {
  id: string
  name: string
}

type CategoryRow = Database['public']['Tables']['category']['Row']

interface CategoryFormData {
  name: string
  slug: string
  is_active: boolean
  is_featured: boolean
  icon_class?: string
  show_in_navbar?: boolean
  navbar_index?: number
}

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
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export default function CategoryModal({ isOpen, onClose, onSuccess, initialData = null }: CategoryModalProps) {
  const router = useRouter()
  const isSlugManuallyEdited = useRef(false)
  const isEditing = Boolean(initialData?.id)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormData>({
    defaultValues: initialData
      ? {
          name: initialData.name,
          slug: initialData.slug,
          is_active: initialData.is_active ?? true,
          is_featured: initialData.is_featured ?? false,
          icon_class: (initialData as any).icon_class ?? '',
          show_in_navbar: (initialData as any).show_in_navbar ?? false,
          navbar_index: (initialData as any).navbar_index ?? 0,
        }
      : {
          name: '',
          slug: '',
          is_active: true,
          is_featured: false,
          icon_class: '',
          show_in_navbar: false,
          navbar_index: 0,
        },
  })

  const isActive = watch('is_active')
  const isFeatured = watch('is_featured')
  const iconClassValue = watch('icon_class')

  const supabase = createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const resetForm = () => {
    clearErrors()
    reset({
      name: '',
      slug: '',
      is_active: true,
      is_featured: false,
      icon_class: '',
      show_in_navbar: false,
      navbar_index: 0,
    })
    isSlugManuallyEdited.current = false
  }

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name,
        slug: initialData.slug,
        is_active: initialData.is_active ?? true,
        is_featured: initialData.is_featured ?? false,
        icon_class: (initialData as any).icon_class ?? '',
        show_in_navbar: (initialData as any).show_in_navbar ?? false,
        navbar_index: (initialData as any).navbar_index ?? 0,
      })
      clearErrors()
      isSlugManuallyEdited.current = true
      return
    }

    resetForm()
  }, [initialData, reset, clearErrors])

  const handleClose = () => {
    if (isSubmitting) return
    resetForm()
    onClose()
  }

  const handleNameChange = (value: string) => {
    setValue('name', value)
    if (!isSlugManuallyEdited.current) setValue('slug', slugify(value), { shouldValidate: true })
  }

  const handleSlugChange = (value: string) => {
    isSlugManuallyEdited.current = true
    setValue('slug', slugify(value), { shouldValidate: true })
  }

  function normalizeIconClass(value: string) {
    const trimmedValue = value.trim()
    if (!trimmedValue) return ''
    return trimmedValue.startsWith('ri-') ? trimmedValue : `ri-${trimmedValue.replace(/^ri-?/, '')}`
  }

  const onSubmit = async (formData: CategoryFormData) => {
    try {
      const trimmedName = formData.name.trim()
      const normalizedSlug = slugify(formData.slug)

      if (!trimmedName) throw new Error('El nombre de la categoria es obligatorio.')
      if (!normalizedSlug) throw new Error('El slug es obligatorio.')

      // use a loose payload type to allow sending extra UI fields
      const payload: any = {
        name: trimmedName,
        slug: normalizedSlug,
        is_active: formData.is_active,
        is_featured: formData.is_featured,
        icon_class: formData.icon_class || null,
        show_in_navbar: formData.show_in_navbar || false,
        navbar_index: formData.navbar_index ?? 0,
      }

      if (isEditing && initialData?.id) {
        const { error: updateError } = await supabase.from('category').update(payload).eq('id', initialData.id)
        if (updateError) throw new Error(`No se pudo actualizar la categoria: ${updateError.message}`)

        onSuccess()
        router.refresh()
        handleClose()
        return
      }

      const { data: createdCategory, error: insertError } = await supabase.from('category').insert(payload).select('id, name').single()
      if (insertError || !createdCategory) throw new Error(`No se pudo crear la categoria: ${insertError?.message ?? 'Error desconocido'}`)

      onSuccess(createdCategory)
      router.refresh()
      handleClose()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Ocurrio un error inesperado al guardar la categoria.'
      setError('root.serverError', { type: 'server', message })
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={isEditing ? 'Editar Categoria' : 'Nueva Categoria'}>
      {errors.root?.serverError?.message ? (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{errors.root.serverError.message}</div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="space-y-2">
          <label htmlFor="category-name" className="text-sm font-semibold text-[#1C1C1C]">
            Nombre de Categoria
          </label>
          <input
            id="category-name"
            type="text"
            required
            {...register('name', { required: true })}
            onChange={(event) => handleNameChange(event.target.value)}
            className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
            placeholder="Ej: Cuidado Capilar"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="category-slug" className="text-sm font-semibold text-[#1C1C1C]">
            Slug
          </label>
          <input
            id="category-slug"
            type="text"
            required
            {...register('slug', { required: true })}
            onChange={(event) => handleSlugChange(event.target.value)}
            className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
            placeholder="cuidado-capilar"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#1C1C1C]">Clase de icono (Remix Icon)</label>
            <div className="flex items-center gap-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-(--border) bg-white">
                <i className={`${iconClassValue ?? ''} text-lg`} aria-hidden />
              </div>
              <input
                {...register('icon_class')}
                placeholder="ri-price-tag-3-line"
                className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
                onChange={(event) => {
                  const normalized = normalizeIconClass(event.target.value)
                  setValue('icon_class', normalized, { shouldDirty: true, shouldTouch: true, shouldValidate: true })
                }}
              />
            </div>
            <p className="text-xs leading-5 text-slate-500">
              Busca un icono en{' '}
              <a href="https://remixicon.com/" target="_blank" rel="noreferrer" className="font-semibold text-[#0047ab] underline-offset-2 hover:underline">
                Remix Icon
              </a>{' '}
              y pega su clase.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#1C1C1C]">Mostrar en Navbar</label>
            <div className="flex items-center justify-between rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-[#1C1C1C]">Navbar</p>
                <p className="text-xs text-[#6b7280]">Mostrar esta categoría en la barra de navegación</p>
              </div>
              <button
                type="button"
                onClick={() => setValue('show_in_navbar', !watch('show_in_navbar'))}
                role="switch"
                aria-checked={watch('show_in_navbar')}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition duration-200 ${watch('show_in_navbar') ? 'bg-[#0047AB]' : 'bg-slate-200'}`}
              >
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition duration-200 ${watch('show_in_navbar') ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            <label className="space-y-2">
              <span className="text-sm font-semibold text-[#1C1C1C]">Índice en Navbar (prioridad)</span>
              <input type="number" min={0} {...register('navbar_index', { valueAsNumber: true })} className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm outline-none transition focus:border-[#0047ab] focus:bg-white focus:ring-2 focus:ring-[#0047ab]/20" />
            </label>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#1C1C1C]">Estado</p>
              <p className="text-xs text-[#6b7280]">Mostrar en el menu principal</p>
            </div>
            <button
              type="button"
              onClick={() => setValue('is_active', !isActive)}
              role="switch"
              aria-checked={isActive}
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
              onClick={() => setValue('is_featured', !isFeatured)}
              role="switch"
              aria-checked={isFeatured}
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
            className="inline-flex h-11 items-center justify-center rounded-xl bg-[#0047AB] px-5 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(0,71,171,0.24)] transition duration-200 hover:bg-[#191970] hover:shadow-[0_14px_28px_rgba(0,71,171,0.28)] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none"
          >
            {isSubmitting ? 'Guardando...' : isEditing ? 'Guardar cambios' : 'Crear categoria'}
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleClose}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white px-5 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB] hover:shadow-[0_10px_20px_rgba(0,71,171,0.08)] disabled:cursor-not-allowed disabled:border-[#e5e7eb] disabled:bg-[#f8fafc] disabled:text-slate-400"
          >
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  )
}
