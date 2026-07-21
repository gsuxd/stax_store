'use client'

import { useEffect, useRef, useState } from 'react'
import { useDebounce } from 'use-debounce'
import { useRouter, useSearchParams } from 'next/navigation'

export default function useInventoryFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const lastWrittenUrlRef = useRef<string>('')

  const currentQ = searchParams.get('q') || ''
  const currentCategories = searchParams.get('categories')?.split(',').filter(Boolean) || []
  const currentBrands = searchParams.get('brands')?.split(',').filter(Boolean) || []

  const [searchTerm, setSearchTerm] = useState(currentQ)
  const [debouncedSearch] = useDebounce(searchTerm, 400)

  const [selectedCategories, setSelectedCategories] = useState<string[]>(currentCategories)
  const [selectedBrands, setSelectedBrands] = useState<string[]>(currentBrands)
  const [debouncedCategories] = useDebounce(selectedCategories, 600)
  const [debouncedBrands] = useDebounce(selectedBrands, 600)

  // Sync URL → state only when the URL changes from outside (e.g. Back/Forward or clearFilters).
  // Skip when the URL already matches the last URL we wrote ourselves, to avoid wiping the user's in-flight input.
  useEffect(() => {
    const incomingUrl = searchParams.toString()
    if (incomingUrl === lastWrittenUrlRef.current) {
      return
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

    if (!hasChanges) return

    const nextSearch = params.toString()
    const nextUrl = `/admin/inventory${nextSearch ? `?${nextSearch}` : ''}`
    if (nextUrl.replace('/admin/inventory?', '') === lastWrittenUrlRef.current) {
      return
    }

    lastWrittenUrlRef.current = nextSearch
    router.replace(nextUrl)
  }, [debouncedSearch, debouncedCategories, debouncedBrands, router, searchParams])

  const clearFilters = () => {
    setSearchTerm('')
    setSelectedCategories([])
    setSelectedBrands([])
    lastWrittenUrlRef.current = ''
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
