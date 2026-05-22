'use client'

import { useEffect } from 'react'
import Modal from '@/components/ui/Modal'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { upsertPromotion } from '@/actions/promotions'
import type { Promotion, PromotionTargetOption } from '@/types/promotions'
import { useL2Auth } from '@/components/auth/L2AuthProvider'

const promotionFormSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(2),
  discount_type: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']),
  discount_value: z.number().min(0.01),
  target_type: z.enum(['PRODUCT', 'CATEGORY', 'BRAND']),
  target_id: z.string().uuid(),
  min_price_threshold: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  is_active: z.boolean(),
})

type PromotionFormValues = z.infer<typeof promotionFormSchema>

const promotionDefaults: PromotionFormValues = {
  name: '',
  discount_type: 'PERCENTAGE',
  discount_value: 10,
  target_type: 'PRODUCT',
  target_id: '',
  min_price_threshold: '',
  start_date: '',
  end_date: '',
  is_active: true,
}

function toDateInputValue(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

function normalizeIsoDate(value: string) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

function getTargetOptions(
  targetType: PromotionFormValues['target_type'],
  products: PromotionTargetOption[],
  categories: PromotionTargetOption[],
  brands: PromotionTargetOption[],
) {
  switch (targetType) {
    case 'CATEGORY':
      return categories
    case 'BRAND':
      return brands
    default:
      return products
  }
}

export default function PromotionEditorModal({
  isOpen,
  onClose,
  initialValues = null,
  products,
  categories,
  brands,
  setToast,
  refresh,
}: {
  isOpen: boolean
  onClose: () => void
  initialValues?: Promotion | null
  products: PromotionTargetOption[]
  categories: PromotionTargetOption[]
  brands: PromotionTargetOption[]
  setToast: (t: { tone: 'success' | 'error'; message: string }) => void
  refresh: () => void
}) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<PromotionFormValues>({
    resolver: zodResolver(promotionFormSchema),
    defaultValues: promotionDefaults,
  })
  const { requireL2 } = useL2Auth()

  const targetType = watch('target_type')
  const targetOptions = getTargetOptions(targetType, products, categories, brands)

  useEffect(() => {
    if (!initialValues) {
      reset(promotionDefaults)
      return
    }

    reset({
      id: initialValues.id,
      name: initialValues.name,
      discount_type: (initialValues.discount_type as PromotionFormValues['discount_type']) ?? 'PERCENTAGE',
      discount_value: initialValues.discount_value,
      target_type: (initialValues.target_type as PromotionFormValues['target_type']) ?? 'PRODUCT',
      target_id: initialValues.target_id ?? '',
      min_price_threshold: initialValues.min_price_threshold != null ? String(initialValues.min_price_threshold) : '',
      start_date: toDateInputValue(initialValues.start_date),
      end_date: toDateInputValue(initialValues.end_date),
      is_active: initialValues.is_active ?? true,
    })
  }, [initialValues, reset])

  useEffect(() => {
    if (!targetOptions.length) {
      return
    }

    const currentTargetId = watch('target_id')
    if (!currentTargetId || !targetOptions.some((option) => option.id === currentTargetId)) {
      setValue('target_id', targetOptions[0].id, { shouldDirty: true, shouldTouch: true, shouldValidate: true })
    }
  }, [targetType, targetOptions, setValue, watch])

  const inputClass = 'h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm outline-none transition focus:border-[#0047ab] focus:bg-white focus:ring-2 focus:ring-[#0047ab]/20'

  const activeTargetLabel = targetOptions.find((option) => option.id === watch('target_id'))?.name ?? 'Selecciona un objetivo'

  async function onSubmit(values: PromotionFormValues) {
    if (!(await requireL2())) return

    try {
      await upsertPromotion({
        id: values.id,
        name: values.name.trim(),
        discount_type: values.discount_type,
        discount_value: Number(values.discount_value),
        target_type: values.target_type,
        target_id: values.target_id,
        min_price_threshold: values.min_price_threshold?.trim() === '' ? null : Number(values.min_price_threshold),
        start_date: normalizeIsoDate(values.start_date || ''),
        end_date: normalizeIsoDate(values.end_date || ''),
        is_active: values.is_active,
      })

      setToast({ tone: 'success', message: values.id ? 'Oferta actualizada' : 'Oferta creada' })
      onClose()
      refresh()
    } catch (error) {
      setToast({ tone: 'error', message: error instanceof Error ? error.message : 'No se pudo guardar la oferta' })
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialValues ? 'Editar oferta' : 'Crear oferta'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 sm:space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 sm:col-span-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Nombre</span>
            <input {...register('name')} className={inputClass} placeholder="Oferta lanzamiento enero" />
            {errors.name ? <p className="text-xs text-red-600">{errors.name.message}</p> : null}
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Tipo de descuento</span>
            <select {...register('discount_type')} className={inputClass}>
              <option value="PERCENTAGE">Porcentaje</option>
              <option value="FIXED_AMOUNT">Monto fijo</option>
            </select>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Valor del descuento</span>
            <input type="number" min={0.01} step="0.01" {...register('discount_value', { valueAsNumber: true })} className={inputClass} />
            {errors.discount_value ? <p className="text-xs text-red-600">{errors.discount_value.message}</p> : null}
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Aplica a</span>
            <select {...register('target_type')} className={inputClass}>
              <option value="PRODUCT">Producto</option>
              <option value="CATEGORY">Categoría</option>
              <option value="BRAND">Marca</option>
            </select>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Objetivo</span>
            <select {...register('target_id')} className={inputClass}>
              {targetOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
            {errors.target_id ? <p className="text-xs text-red-600">{errors.target_id.message}</p> : null}
            <p className="text-xs text-slate-500">Seleccionado: {activeTargetLabel}</p>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Mínimo de compra opcional</span>
            <input type="text" inputMode="decimal" {...register('min_price_threshold')} className={inputClass} placeholder="Ej: 50" />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Fecha de inicio</span>
            <input type="date" {...register('start_date')} className={inputClass} />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-[#1C1C1C]">Fecha de fin</span>
            <input type="date" {...register('end_date')} className={inputClass} />
          </label>

          <Controller
            control={control}
            name="is_active"
            render={({ field }) => (
              <div className="sm:col-span-2 flex items-center justify-between rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-[#1C1C1C]">Estado</p>
                  <p className="text-xs text-slate-500">Visible en la tienda</p>
                  <p className="mt-1 text-xs text-slate-500">Para darle más visibilidad, recomendamos crear también un banner o una card.</p>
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
            {isSubmitting ? 'Guardando...' : initialValues ? 'Guardar cambios' : 'Crear oferta'}
          </button>
          <button type="button" onClick={onClose} className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-[#d3d3d3] bg-white px-5 text-sm font-semibold text-[#4a4a4a] transition hover:border-[#0047ab] hover:text-[#0047ab] sm:flex-none">
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  )
}