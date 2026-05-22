'use client'

import { useEffect, useState } from 'react'
import { useDebounce } from 'use-debounce'
import { useRouter, useSearchParams } from 'next/navigation'

export default function useInventoryFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const currentQ = searchParams.get('q') || ''
  const currentCategories = searchParams.get('categories')?.split(',').filter(Boolean) || []
  const currentBrands = searchParams.get('brands')?.split(',').filter(Boolean) || []

  const [searchTerm, setSearchTerm] = useState(currentQ)
  const [debouncedSearch] = useDebounce(searchTerm, 400)

  const [selectedCategories, setSelectedCategories] = useState<string[]>(currentCategories)
  const [selectedBrands, setSelectedBrands] = useState<string[]>(currentBrands)
  const [debouncedCategories] = useDebounce(selectedCategories, 600)
  const [debouncedBrands] = useDebounce(selectedBrands, 600)

  // Sync when URL params change from outside (e.g., clearing filters)
  useEffect(() => {
    setSearchTerm(searchParams.get('q') || '')
    setSelectedCategories(searchParams.get('categories')?.split(',').filter(Boolean) || [])
    setSelectedBrands(searchParams.get('brands')?.split(',').filter(Boolean) || [])
  }, [searchParams])

  useEffect(() => {
    const newQ = debouncedSearch
    const newCats = debouncedCategories.join(',')
    const newBrands = debouncedBrands.join(',')

    const params = new URLSearchParams(searchParams.toString())
    let hasChanges = false

    if (newQ !== (searchParams.get('q') || '')) {
      if (newQ) params.set('q', newQ)
      else params.delete('q')
      hasChanges = true
    }

    if (newCats !== (searchParams.get('categories') || '')) {
      if (newCats) params.set('categories', newCats)
      else params.delete('categories')
      hasChanges = true
    }

    if (newBrands !== (searchParams.get('brands') || '')) {
      if (newBrands) params.set('brands', newBrands)
      else params.delete('brands')
      hasChanges = true
    }

    if (hasChanges) {
      router.replace(`/admin/inventory?${params.toString()}`)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, debouncedCategories, debouncedBrands])

  const clearFilters = () => {
    setSearchTerm('')
    setSelectedCategories([])
    setSelectedBrands([])
    router.replace('/admin/inventory')
  }

  const hasActiveFilters = Boolean(currentQ) || currentCategories.length > 0 || currentBrands.length > 0

  return {
    searchTerm,
    setSearchTerm,
    selectedCategories,
    setSelectedCategories,
    selectedBrands,
    setSelectedBrands,
    clearFilters,
    hasActiveFilters,
  }
}
