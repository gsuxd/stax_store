import { z } from "zod";

const slugRegex = /^[a-z0-9-]+$/;
const hexRegex = /^#[0-9A-Fa-f]{6}$/;

export const categorySchema = z.object({
  name: z.string().min(2, "Mínimo 2 caracteres"),
  slug: z
    .string()
    .min(2, "Mínimo 2 caracteres")
    .regex(
      slugRegex,
      "Formato de slug inválido (solo minúsculas, números y guiones)",
    ),
  is_active: z.boolean().default(true),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

export const brandSchema = z.object({
  name: z.string().min(2, "Mínimo 2 caracteres"),
  slug: z
    .string()
    .min(2, "Mínimo 2 caracteres")
    .regex(
      slugRegex,
      "Formato de slug inválido (solo minúsculas, números y guiones)",
    ),
  primary_color: z
    .string()
    .regex(hexRegex, "Formato hexadecimal inválido (ej: #0047AB)"),
  logo: z.any().optional(),
  is_active: z.boolean().default(true),
  show_in_storefront: z.boolean().default(false),
});

export type BrandFormValues = z.infer<typeof brandSchema>;

export const variantSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1, "Nombre requerido"),
  sku: z.string().min(3, "Mínimo 3 caracteres"),
  attributes: z.record(z.string(), z.string()).optional().default({}),
  stock: z.coerce.number().int("Debe ser un número entero").min(0, "Mínimo 0"),
  price_adjustment: z.coerce.number().default(0),
  cost_usd: z.coerce.number().min(0, "El costo no puede ser negativo").default(0),
});

export type VariantFormValues = z.infer<typeof variantSchema>;

export const productSchema = z.object({
  name: z.string().min(3, "Mínimo 3 caracteres"),
  sku: z.string().min(3, "Mínimo 3 caracteres"),
  description: z.string().min(10, "Mínimo 10 caracteres"),
  price_usd: z.coerce.number().min(0.01, "El precio debe ser mayor a 0"),
  cost_usd: z.coerce.number().min(0, "El costo no puede ser negativo").default(0),
  brand_id: z.string().uuid("Seleccione una marca válida"),
  categories: z.array(z.string()).min(1, "Seleccione al menos una categoría"),
  images: z.any().optional(),
  specifications: z.record(z.string(), z.string()).optional().default({}),
  variants: z.array(variantSchema).min(1, "Debe tener al menos una variante"),
});

export type ProductFormValues = z.infer<typeof productSchema>;
