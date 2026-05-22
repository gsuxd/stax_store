'use client'

import { useEffect, useState } from 'react'
import Modal from '@/components/ui/Modal'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { UploadCloud } from 'lucide-react'
import type { PromotionBanner } from '@/types/promotions'
import { upsertPromotionBanner } from '@/actions/promotions'
import { getImageDimensions, isSixteenByNine } from '@/lib/utils/image'
import { useL2Auth } from '@/components/auth/L2AuthProvider'

const bannerFormSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(2),
  subtitle: z.string().optional().default(''),
  image_url: z.string().url(),
  chip_text: z.string().optional().default(''),
  chip_icon_class: z.string().optional().default(''),
  primary_button_text: z.string().optional().default('Ver más'),
  secondary_button_text: z.string().optional().default(''),
  secondary_button_url: z.string().optional().default(''),
  link_url: z.string().optional().default(''),
  discount_badge: z.string().optional().default(''),
  sort_order: z.coerce.number().int().default(0),
  is_active: z.boolean().default(true),
})

type BannerFormValues = z.infer<typeof bannerFormSchema>

const bannerDefaults: BannerFormValues = {
  title: '',
  subtitle: '',
  image_url: '',
  chip_text: '',
  chip_icon_class: '',
  primary_button_text: 'Ver más',
  secondary_button_text: '',
  secondary_button_url: '',
  link_url: '',
  discount_badge: '',
  sort_order: 0,
  is_active: true,
}

export default function BannerEditorModal({
  isOpen,
  onClose,
  initialValues = null,
  uploadPromotionImage,
  setToast,
  refresh,
}: {
  isOpen: boolean
  onClose: () => void
  initialValues?: PromotionBanner | null
  uploadPromotionImage: (file: File, scope: 'banners' | 'cards') => Promise<string>
  setToast: (t: { tone: 'success' | 'error'; message: string }) => void
  refresh: () => void
}) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string>('')
  const { requireL2 } = useL2Auth()

  const { register, handleSubmit, reset, clearErrors, setError, setValue, control, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(bannerFormSchema),
    defaultValues: bannerDefaults,
  })

  function normalizeChipIconClass(value: string) {
    const trimmedValue = value.trim()
    if (!trimmedValue) return ''
    return trimmedValue.startsWith('ri-') ? trimmedValue : `ri-${trimmedValue.replace(/^ri-?/, '')}`
  }

  useEffect(() => {
    if (!initialValues) {
      reset(bannerDefaults)
      setSelectedFile(null)
      setPreviewUrl('')
      return
    }

    reset({
      id: initialValues.id,
      title: initialValues.title,
      subtitle: initialValues.subtitle ?? '',
      image_url: initialValues.image_url,
      chip_text: initialValues.chip_text ?? '',
      chip_icon_class: initialValues.chip_icon_class ?? '',
      primary_button_text: initialValues.primary_button_text ?? 'Ver más',
      secondary_button_text: initialValues.secondary_button_text ?? '',
      secondary_button_url: initialValues.secondary_button_url ?? '',
      link_url: initialValues.link_url ?? '',
      discount_badge: initialValues.discount_badge ?? '',
      sort_order: initialValues.sort_order,
      is_active: initialValues.is_active,
    })
    setSelectedFile(null)
    setPreviewUrl(initialValues.image_url)
  }, [initialValues, reset])

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  async function uploadSelectedImage(values: BannerFormValues) {
    if (selectedFile) {
      const objectUrl = URL.createObjectURL(selectedFile)

      try {
        const { width, height } = await getImageDimensions(objectUrl)
        if (!isSixteenByNine(width, height)) {
          setError('image_url', { type: 'validate', message: 'La imagen debe ser 16:9' })
          return null
        }
      } finally {
        URL.revokeObjectURL(objectUrl)
      }

      return await uploadPromotionImage(selectedFile, 'banners')
    }

    const imageUrl = values.image_url.trim()
    if (!imageUrl) {
      setError('image_url', { type: 'validate', message: 'Ingresa una imagen' })
      return null
    }

    const { width, height } = await getImageDimensions(imageUrl)
    if (!isSixteenByNine(width, height)) {
      setError('image_url', { type: 'validate', message: 'La imagen debe ser 16:9' })
      return null
    }

    return imageUrl
  }

  async function onSubmit(values: BannerFormValues) {
    if (!(await requireL2())) return

    try {
      const resolvedImageUrl = await uploadSelectedImage(values)
      if (!resolvedImageUrl) return

      await upsertPromotionBanner({
        id: values.id,
        title: values.title.trim(),
        subtitle: values.subtitle?.trim() || null,
        image_url: resolvedImageUrl,
        chip_text: values.chip_text?.trim() || null,
        chip_icon_class: values.chip_icon_class?.trim() || null,
        primary_button_text: values.primary_button_text?.trim() || 'Ver más',
        secondary_button_text: values.secondary_button_text?.trim() || null,
        secondary_button_url: values.secondary_button_url?.trim() || null,
        link_url: values.link_url?.trim() || null,
        discount_badge: values.discount_badge?.trim() || null,
        sort_order: values.sort_order,
        is_active: values.is_active,
      })
      setToast({ tone: 'success', message: values.id ? 'Banner actualizado' : 'Banner creado' })
      onClose()
      refresh()
    } catch (err) {
      setToast({ tone: 'error', message: err instanceof Error ? err.message : 'No se pudo guardar el banner' })
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const objectUrl = URL.createObjectURL(file)
      try {
        const { width, height } = await getImageDimensions(objectUrl)
        if (!isSixteenByNine(width, height)) {
          setError('image_url', { type: 'validate', message: 'La imagen debe ser 16:9' })
          return
        }
      } finally {
        // Keep the object URL for the preview while the modal stays open.
      }

      if (previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl)
      }

      setSelectedFile(file)
      setPreviewUrl(objectUrl)
      clearErrors('image_url')
    } catch (err) {
      setToast({ tone: 'error', message: err instanceof Error ? err.message : 'No se pudo subir la imagen' })
    }
    e.currentTarget.value = ''
  }

  const inputClass = 'h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm outline-none transition focus:border-[#0047ab] focus:bg-white focus:ring-2 focus:ring-[#0047ab]/20'

  const displayedImageUrl = previewUrl || initialValues?.image_url || ''

  async function handleValidSubmit(values: BannerFormValues) {
    await onSubmit(values)
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialValues ? 'Editar banner' : 'Crear banner'}>
      <form onSubmit={handleSubmit(handleValidSubmit)} className="space-y-4 sm:space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 sm:col-span-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Título</span>
            <input {...register('title')} className={inputClass} />
            {errors.title ? <p className="text-xs text-red-600">{errors.title.message}</p> : null}
          </label>

          <label className="space-y-2 sm:col-span-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Subtítulo</span>
            <textarea {...register('subtitle')} rows={3} className="w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 py-3 text-sm outline-none transition focus:border-[#0047ab] focus:bg-white focus:ring-2 focus:ring-[#0047ab]/20" />
          </label>

          <label className="space-y-2 sm:col-span-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Imagen de fondo</span>
            {displayedImageUrl ? (
              <div className="overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white">
                <div className="relative aspect-video w-full bg-[linear-gradient(90deg,#0047ab_0%,#1d5bd1_50%,#0047ab_100%)]">
                  <img src={displayedImageUrl} alt="Vista previa de banner" className="h-full w-full object-cover" />
                </div>
              </div>
            ) : null}
            <div className="grid gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
              <label className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition hover:border-[#0047ab] hover:text-[#0047ab] sm:w-auto">
                <UploadCloud className="h-4 w-4" />
                Subir archivo
                <input type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
              </label>
              <p className="text-xs leading-5 text-slate-500">También puedes pegar una URL pública. La subida usa el bucket compartido de imágenes.</p>
            </div>
            <input {...register('image_url')} placeholder="https://..." className={inputClass} />
            {errors.image_url ? <p className="text-xs text-red-600">{errors.image_url.message}</p> : null}
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Texto del chip</span>
            <input {...register('chip_text')} placeholder="Nueva temporada" className={inputClass} />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Clase de icono del chip</span>
            <input
              {...register('chip_icon_class')}
              placeholder="ri-price-tag-3-line"
              className={inputClass}
              onChange={(event) => {
                const normalizedValue = normalizeChipIconClass(event.target.value)
                setValue('chip_icon_class', normalizedValue, { shouldDirty: true, shouldTouch: true, shouldValidate: true })
              }}
            />
            <p className="text-xs leading-5 text-slate-500">
              Busca un icono en{' '}
              <a href="https://remixicon.com/" target="_blank" rel="noreferrer" className="font-semibold text-[#0047ab] underline-offset-2 hover:underline">
                Remix Icon
              </a>{' '}
              y pega su clase.
            </p>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Texto botón primario</span>
            <input {...register('primary_button_text')} placeholder="Ver colección" className={inputClass} />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">URL botón primario</span>
            <input {...register('link_url')} placeholder="https://..." className={inputClass} />
            {errors.link_url ? <p className="text-xs text-red-600">{errors.link_url.message}</p> : null}
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Texto botón secundario (opcional)</span>
            <input {...register('secondary_button_text')} placeholder="Ofertas del día" className={inputClass} />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">URL botón secundario (opcional)</span>
            <input {...register('secondary_button_url')} placeholder="https://..." className={inputClass} />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Badge descuento</span>
            <input {...register('discount_badge')} placeholder="-30%" className={inputClass} />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Orden</span>
            <input type="number" min={0} {...register('sort_order', { valueAsNumber: true })} className={inputClass} />
            {errors.sort_order ? <p className="text-xs text-red-600">{errors.sort_order.message}</p> : null}
          </label>

          <Controller
            control={control}
            name="is_active"
            render={({ field }) => (
              <div className="sm:col-span-2 flex items-center justify-between rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-[#1C1C1C]">Estado</p>
                  <p className="text-xs text-slate-500">Visible en storefront</p>
                </div>
                <button
                  type="button"
                  onClick={() => field.onChange(!field.value)}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition duration-200 ${field.value ? 'bg-[#0047ab]' : 'bg-slate-200'}`}
                >
                  <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition duration-200 ${field.value ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            )}
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={isSubmitting} className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#0047ab] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(0,71,171,0.2)] transition hover:bg-[#191970] disabled:cursor-not-allowed disabled:opacity-70 sm:flex-none">
            {isSubmitting ? 'Guardando...' : initialValues ? 'Guardar cambios' : 'Crear banner'}
          </button>
          <button type="button" onClick={onClose} className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-[#d3d3d3] bg-white px-5 text-sm font-semibold text-[#4a4a4a] transition hover:border-[#0047ab] hover:text-[#0047ab] sm:flex-none">
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  )
}
