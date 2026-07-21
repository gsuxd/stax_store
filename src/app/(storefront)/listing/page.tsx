import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import ProductListingClient from '@/components/storefront/ProductListingClient'
import type { ProductSearchFilters } from '@/hooks/useProductSearch'

type ListingSearchParams = {
  query?: string
  category?: string
  brand?: string
  price_min?: string
  price_max?: string
  sort?: string
  page?: string
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value)
}

function parseNumber(value?: string) {
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
}

function parseListingParams(searchParams: ListingSearchParams): {
  initialFilters: Partial<ProductSearchFilters>
  initialPage: number
} {
  const sort = searchParams.sort
  const initialFilters: Partial<ProductSearchFilters> = {
    query: searchParams.query?.trim() ?? '',
    // support multiple category query params or comma-separated values (normalize sorted)
    categoryIds: searchParams.category
      ? (Array.isArray(searchParams.category)
          ? (searchParams.category as string[]).slice().filter(Boolean).sort()
          : String(searchParams.category)
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
              .sort())
      : undefined,
    brandId: searchParams.brand || undefined,
    minPrice: parseNumber(searchParams.price_min),
    maxPrice: parseNumber(searchParams.price_max),
    sortBy:
      sort === 'price_asc' || sort === 'price_desc' || sort === 'newest'
        ? sort
        : 'newest',
  }

  // Discard any UUID-shaped params that are malformed to avoid zod throwing on the server action
  if (initialFilters.categoryIds) {
    initialFilters.categoryIds = initialFilters.categoryIds.filter(isUuid)
    if (initialFilters.categoryIds.length === 0) {
      initialFilters.categoryIds = undefined
    }
  }
  if (initialFilters.brandId && !isUuid(initialFilters.brandId)) {
    initialFilters.brandId = undefined
  }

  const initialPage = Math.max(1, Number(searchParams.page ?? '1') || 1)

  return { initialFilters, initialPage }
}

function buildListingKey(initialFilters: Partial<ProductSearchFilters>, initialPage: number) {
  return JSON.stringify({
    query: initialFilters.query ?? "",
    categoryIds: initialFilters.categoryIds ?? [],
    brandId: initialFilters.brandId ?? null,
    minPrice: initialFilters.minPrice ?? null,
    maxPrice: initialFilters.maxPrice ?? null,
    sortBy: initialFilters.sortBy ?? "newest",
    page: initialPage,
  })
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<ListingSearchParams>
}): Promise<Metadata> {
  const resolvedSearchParams = await searchParams
  const query = resolvedSearchParams.query?.trim()

  const title = query ? `Resultados para “${query}”` : 'Productos'
  const description = query
    ? `Resultados de búsqueda para “${query}” en Shop Stax.`
    : 'Explora el catálogo de productos publicados en Shop Stax.'

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
    },
  }
}

export default async function ListingPage({
  searchParams,
}: {
  searchParams: Promise<ListingSearchParams>
}) {
  const [resolvedSearchParams, supabase] = await Promise.all([
    searchParams,
    createClient(),
  ])

  const { initialFilters, initialPage } = parseListingParams(resolvedSearchParams)
  const listingKey = buildListingKey(initialFilters, initialPage)

  const [categoriesResult, brandsResult] = await Promise.all([
    supabase
      .from('category')
      .select('id, name')
      .eq('is_active', true)
      .order('name', { ascending: true }),
    supabase
      .from('brand')
      .select('id, name')
      .eq('is_active', true)
      .order('name', { ascending: true }),
  ])

  if (categoriesResult.error || brandsResult.error) {
    return (
      <section className="mx-auto mt-8 w-full max-w-7xl rounded-2xl border border-blue-200 bg-blue-50 p-6 text-blue-700">
        No se pudieron cargar los filtros del catálogo.
      </section>
    )
  }

  return (
    <ProductListingClient
      key={listingKey}
      categories={(categoriesResult.data ?? []).map((category) => ({ id: category.id, name: category.name }))}
      brands={(brandsResult.data ?? []).map((brand) => ({ id: brand.id, name: brand.name }))}
      initialFilters={initialFilters}
      initialPage={initialPage}
    />
  )
}
