"use server"

import { createClient } from "@/lib/supabase/server"
import { searchProductsInputSchema, autocompleteInputSchema } from "./schema/search.schema"
import { throwLogged } from "@/lib/logger"
import { z } from "zod"

function escapeIlikeWildcards(input: string): string {
  return input.replace(/[\\%_]/g, "\\$&")
}

export type ProductCardData = {
  id: string
  slug: string
  name: string
  price_usd: number
  image_url: string | null
  category: {
    name: string
    slug: string
  } | null
  brand: {
    name: string
    slug: string
  } | null
  created_at: string | null
}

export type SearchResponse = {
  products: ProductCardData[]
  totalCount: number
  currentPage: number
  totalPages: number
}

type SearchProductsInput = z.input<typeof searchProductsInputSchema>

type ProductSearchRow = {
  id: string
  slug: string
  name: string
  price_usd: number
  image_url: string | null
  created_at: string | null
  brand: { name: string; slug: string } | null
  product_category: Array<{
    category: { name: string; slug: string } | null
  }> | null
  product_image: Array<{
    image_url: string
    display_order: number | null
  }> | null
}

export async function searchProducts(input: SearchProductsInput): Promise<SearchResponse> {
  const parsed = searchProductsInputSchema.parse(input)
  const supabase = await createClient()

  const queryText = parsed.query?.trim() ?? ""
  let query = supabase
    .from("product")
    .select(
      "id, slug, name, price_usd, image_url, created_at, brand(name, slug), product_category(category(name, slug)), product_image(image_url, display_order)",
      { count: "exact" },
    )
    .eq("is_published", true);

  if (queryText) {
    const escaped = escapeIlikeWildcards(queryText)
    query = query.or(`name.ilike.%${escaped}%,sku.ilike.%${escaped}%`)
  }

  // Filtrar solo productos publicados con stock disponible.
  // 2.11: el join con product!inner(is_published) impide que el filtro
  // de stock filtre productos no publicados.
  const { data: variantsWithStock } = await supabase
    .from('product_variant')
    .select('product_id, product:product!inner(is_published)')
    .eq('product.is_published', true)
    .gt('stock', 0)

  const productIdsWithStock = [...new Set((variantsWithStock ?? []).map((v) => v.product_id).filter(Boolean) as string[])]

  if (productIdsWithStock.length === 0) {
    return { products: [], totalCount: 0, currentPage: parsed.page, totalPages: 1 }
  }

  query = query.in('id', productIdsWithStock)

  if (parsed.categoryIds && parsed.categoryIds.length > 0) {
    const { data: productCategoryRows, error: categoryFilterError } = await supabase
      .from("product_category")
      .select("product_id")
      .in("category_id", parsed.categoryIds)

    if (categoryFilterError) {
      throwLogged('searchProducts', 'Error filtering by category', categoryFilterError)
    }

    const productIds = Array.from(new Set((productCategoryRows ?? []).map((row) => row.product_id).filter((productId): productId is string => Boolean(productId))))

    if (productIds.length === 0) {
      return {
        products: [],
        totalCount: 0,
        currentPage: parsed.page,
        totalPages: 1,
      }
    }

    query = query.in("id", productIds)
  }

  if (parsed.brandId) {
    query = query.eq("brand_id", parsed.brandId)
  }

  if (parsed.minPrice !== undefined) {
    query = query.gte("price_usd", parsed.minPrice)
  }

  if (parsed.maxPrice !== undefined) {
    query = query.lte("price_usd", parsed.maxPrice)
  }

  switch (parsed.sortBy) {
    case "price_asc":
      query = query.order("price_usd", { ascending: true })
      break
    case "price_desc":
      query = query.order("price_usd", { ascending: false })
      break
    case "newest":
    default:
      query = query.order("created_at", { ascending: false })
      break
  }

  const start = (parsed.page - 1) * parsed.limit
  const end = start + parsed.limit - 1

  const { data, error, count } = await query.range(start, end)

  if (error) {
    throwLogged('searchProducts', 'Error searching products', error)
  }

  const products = ((data ?? []) as unknown as ProductSearchRow[]).map((product) => {
    const primaryImage =
      product.product_image
        ?.slice()
        .sort((left, right) => {
          const leftOrder = left.display_order ?? Number.MAX_SAFE_INTEGER
          const rightOrder = right.display_order ?? Number.MAX_SAFE_INTEGER
          return leftOrder - rightOrder
        })[0] ?? null

    const category = product.product_category?.[0]?.category ?? null

    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      price_usd: product.price_usd,
      image_url: product.image_url ?? primaryImage?.image_url ?? null,
      category,
      brand: product.brand,
      created_at: product.created_at,
    }
  })

  const totalCount = count ?? 0

  return {
    products,
    totalCount,
    currentPage: parsed.page,
    totalPages: parsed.limit > 0 ? Math.max(1, Math.ceil(totalCount / parsed.limit)) : 0,
  }
}

export type AutocompleteInput = z.input<typeof autocompleteInputSchema>

export async function autocompleteProducts(input: AutocompleteInput) {
  const parsed = autocompleteInputSchema.parse(input)
  const supabase = await createClient()

  const queryText = parsed.query?.trim() ?? ""
  let query = supabase
    .from("product")
    .select("id, slug, name, price_usd, image_url, created_at, brand(name, slug)")
    .eq("is_published", true)

  if (queryText) {
    const escaped = escapeIlikeWildcards(queryText)
    query = query.or(`name.ilike.%${escaped}%,sku.ilike.%${escaped}%`)
  }

  // Filtrar solo productos con stock disponible
  const { data: stockData } = await supabase
    .from('product_variant')
    .select('product_id')
    .gt('stock', 0)

  const idsWithStock = [...new Set((stockData ?? []).map((v) => v.product_id).filter(Boolean) as string[])]
  if (idsWithStock.length > 0) {
    query = query.in('id', idsWithStock)
  } else {
    return { products: [], totalCount: 0 }
  }

  const { data, error } = await query.order("name").limit(parsed.limit)

  if (error) {
    throwLogged('autocompleteProducts', 'Error autocompleting products', error)
  }

  const products = ((data ?? []) as unknown as ProductSearchRow[]).map((product) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    price_usd: product.price_usd,
    image_url: product.image_url,
    category: null,
    brand: product.brand,
    created_at: product.created_at,
  }))

  return {
    products,
    totalCount: 0,
  }
}

export type BrandOption = {
  id: string
  name: string
}

export async function getBrandsForCategories(categoryIds: string[]) {
  const uniqueCategoryIds = Array.from(new Set(categoryIds.filter(Boolean)))
  const supabase = await createClient()

  if (uniqueCategoryIds.length === 0) {
    const { data, error } = await supabase
      .from("brand")
      .select("id, name")
      .eq("is_active", true)
      .order("name", { ascending: true })

    if (error) {
      throwLogged('getBrandsForCategories', 'Error loading brands', error)
    }

    return (data ?? []) as BrandOption[]
  }

  const { data: productCategoryRows, error: categoryError } = await supabase
    .from("product_category")
    .select("product_id")
    .in("category_id", uniqueCategoryIds)

  if (categoryError) {
    throwLogged('getBrandsForCategories', 'Error loading brands for categories', categoryError)
  }

  const productIds = Array.from(
    new Set((productCategoryRows ?? []).map((row) => row.product_id).filter((productId): productId is string => Boolean(productId))),
  )

  if (productIds.length === 0) {
    return [] as BrandOption[]
  }

  const { data: products, error: productError } = await supabase
    .from("product")
    .select("brand_id, brand!inner(id, name)")
    .eq("is_published", true)
    .in("id", productIds)

  if (productError) {
    throwLogged('getBrandsForCategories', 'Error loading brands for categories (products)', productError)
  }

  const brandMap = new Map<string, BrandOption>()
  for (const product of (products ?? []) as Array<{ brand_id: string | null; brand: BrandOption | null }>) {
    if (!product.brand_id || !product.brand) continue
    brandMap.set(product.brand_id, product.brand)
  }

  return Array.from(brandMap.values()).sort((left, right) => left.name.localeCompare(right.name))
}
