import { z } from 'zod'

export const searchProductsInputSchema = z.object({
  query: z.string().trim().optional(),
  categoryIds: z.array(z.string().uuid()).optional(),
  brandId: z.uuid().optional(),
  minPrice: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.coerce.number().optional(),
  ),
  maxPrice: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.coerce.number().optional(),
  ),
  sortBy: z.enum(["relevance", "price_asc", "price_desc", "newest"]),
  page: z.coerce.number().int().min(1),
  limit: z.coerce.number().int().min(1).max(50),
})

export const autocompleteInputSchema = z.object({
  query: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(50),
})
