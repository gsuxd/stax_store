import { cacheLife, cacheTag } from 'next/cache'
import { createServiceClient } from '@/lib/supabase/server'

export type StorefrontCategoryCard = {
  id: string
  name: string
  icon: string
  count: string
}

function normalizeIconClass(value: string | null | undefined) {
  const trimmed = value?.trim()
  if (!trimmed) return 'ri-price-tag-3-line'
  return trimmed.startsWith('ri-') ? trimmed : `ri-${trimmed.replace(/^ri-?/, '')}`
}

function formatCategoryCount(count: number) {
  if (count <= 0) return '+0'

  const roundedDownToTen = Math.floor(count / 10) * 10
  return `+${Math.max(10, roundedDownToTen)}`
}

export async function getStorefrontCategoryCards(): Promise<StorefrontCategoryCard[]> {
  'use cache'
  cacheLife('storefront')
  cacheTag('category-cards')

  const supabase = createServiceClient()

  const [categoriesRes, productCategoryRes] = await Promise.all([
    supabase
      .from('category')
      .select('id, name, icon_class')
      .eq('is_active', true)
      .eq('show_in_navbar', true)
      .order('navbar_index', { ascending: true })
      .order('name', { ascending: true }),
    supabase
      .from('product_category')
      .select('category_id, product!inner(is_published)')
  ])

  const productCountsByCategoryId = (productCategoryRes.data ?? []).reduce<Record<string, number>>((accumulator, row) => {
    const categoryId = row.category_id
    if (!categoryId) return accumulator

    const productIsPublished = Boolean((row as { product?: { is_published?: boolean | null } }).product?.is_published)
    if (!productIsPublished) return accumulator

    accumulator[categoryId] = (accumulator[categoryId] ?? 0) + 1
    return accumulator
  }, {})

  return (categoriesRes.data ?? []).map((category: { id: string; name: string; icon_class: string | null }) => ({
    id: category.id,
    name: category.name,
    count: formatCategoryCount(productCountsByCategoryId[category.id] ?? 0),
    icon: normalizeIconClass(category.icon_class),
  }))
}