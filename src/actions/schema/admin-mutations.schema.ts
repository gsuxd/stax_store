import { z } from 'zod'

export const productVariantSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().min(1),
  sku: z.string().min(1),
  attributes: z.record(z.string(), z.string()).optional().default({}),
  stock: z.coerce.number().int().min(0),
  price_adjustment: z.coerce.number().default(0),
  cost_usd: z.coerce.number().min(0).default(0),
})

export const productInputSchema = z.object({
  id: z.uuid().optional(),
  slug: z.string().min(1),
  name: z.string().min(3),
  sku: z.string().min(3),
  description: z.string().min(10),
  price_usd: z.coerce.number().min(0.01),
  cost_usd: z.coerce.number().min(0).default(0),
  brand_id: z.uuid(),
  categories: z.array(z.uuid()).min(1),
  specifications: z.record(z.string(), z.string()).optional().default({}),
  variants: z.array(productVariantSchema).min(1),
  existingImages: z.array(z.string().min(1)).default([]),
  newFiles: z.array(z.any()).default([]),
})

export const brandInputSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().min(2),
  slug: z.string().min(2),
  primary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  is_active: z.boolean().default(true),
  show_in_storefront: z.boolean().default(false),
  logoUrl: z.string().min(1).optional().nullable(),
  logoFile: z.any().optional().nullable(),
})

export const categoryInputSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().min(2),
  slug: z.string().min(2),
  is_active: z.boolean().default(true),
  icon_class: z.string().optional().nullable(),
  show_in_navbar: z.boolean().default(false),
  navbar_index: z.coerce.number().int().default(0),
})

export const deleteBrandSchema = z
  .object({
    brandId: z.uuid(),
    mode: z.enum(['delete_products', 'reassign']),
    reassignToBrandId: z.uuid().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.mode === 'reassign' && !data.reassignToBrandId) {
      ctx.addIssue({
        code: 'custom',
        path: ['reassignToBrandId'],
        message: 'Selecciona la marca destino para reasignar los productos.',
      })
    }
    if (data.mode === 'reassign' && data.reassignToBrandId === data.brandId) {
      ctx.addIssue({
        code: 'custom',
        path: ['reassignToBrandId'],
        message: 'La marca destino no puede ser la misma que se va a eliminar.',
      })
    }
  })

export const deleteCategorySchema = z
  .object({
    categoryId: z.uuid(),
    mode: z.enum(['delete_products', 'reassign']),
    reassignToCategoryId: z.uuid().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.mode === 'reassign' && !data.reassignToCategoryId) {
      ctx.addIssue({
        code: 'custom',
        path: ['reassignToCategoryId'],
        message: 'Selecciona la categoría destino para reasignar los productos.',
      })
    }
    if (data.mode === 'reassign' && data.reassignToCategoryId === data.categoryId) {
      ctx.addIssue({
        code: 'custom',
        path: ['reassignToCategoryId'],
        message: 'La categoría destino no puede ser la misma que se va a eliminar.',
      })
    }
  })

export const saleItemSchema = z.object({
  product_id: z.uuid(),
  variant_id: z.uuid(),
  quantity: z.coerce.number().int().min(1),
  unit_price: z.coerce.number().min(0),
})

export const saleDeliverySchema = z.object({
  delivery_method: z.enum(['nacional', 'delivery', 'pickup']),
  national_carrier: z.string().optional().nullable(),
  national_agency_address: z.string().optional().nullable(),
}).superRefine((data, ctx) => {
  if (data.delivery_method === 'nacional') {
    if (!data.national_carrier?.trim()) {
      ctx.addIssue({ code: 'custom', path: ['national_carrier'], message: 'Selecciona la empresa de envío' })
    }
    if (!data.national_agency_address?.trim()) {
      ctx.addIssue({ code: 'custom', path: ['national_agency_address'], message: 'Indica la dirección de la agencia' })
    }
  }
})

export const saleInputSchema = z.object({
  customer_name: z.string().min(1),
  customer_email: z.string().email().optional().nullable().or(z.literal('').transform(() => undefined)),
  customer_phone: z.string().optional().nullable(),
  shipping_address: z.string().optional().nullable(),
  currency_paid: z.enum(['USD', 'VES']),
  exchange_rate_snapshot: z.coerce.number().min(0).optional().nullable(),
  payment_reference: z.string().max(255).optional().nullable(),
  custom_discount_usd: z.coerce.number().min(0).optional().nullable(),
  promotion_id: z.uuid().optional().nullable(),
  promotion_discount_usd: z.coerce.number().min(0).optional().nullable(),
  include_iva: z.boolean().optional().default(false),
  include_igtf: z.boolean().optional().default(false),
  iva_amount: z.coerce.number().min(0).optional().nullable(),
  igtf_amount: z.coerce.number().min(0).optional().nullable(),
  payment_type: z.string().max(64).optional().nullable(),
  delivery_method: z.enum(['nacional', 'delivery', 'pickup']).optional().nullable(),
  national_carrier: z.string().optional().nullable(),
  national_agency_address: z.string().optional().nullable(),
  items: z.array(saleItemSchema).min(1),
  saved_cart_id: z.string().uuid().optional().nullable(),
}).superRefine((data, ctx) => {
  // 1.7: si la venta es en VES, la tasa BCV es obligatoria y > 0.
  if (data.currency_paid === 'VES' && (!data.exchange_rate_snapshot || data.exchange_rate_snapshot <= 0)) {
    ctx.addIssue({
      code: 'custom',
      path: ['exchange_rate_snapshot'],
      message: 'La tasa BCV es obligatoria para ventas en VES.',
    })
  }
  if (data.delivery_method === 'nacional') {
    if (!data.national_carrier?.trim()) {
      ctx.addIssue({ code: 'custom', path: ['national_carrier'], message: 'Selecciona la empresa de envío' })
    }
    if (!data.national_agency_address?.trim()) {
      ctx.addIssue({ code: 'custom', path: ['national_agency_address'], message: 'Indica la dirección de la agencia' })
    }
  }
})
