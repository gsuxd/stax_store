'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { autocompleteProducts, type ProductCardData } from '@/actions/search'

const AUTOCOMPLETE_DEBOUNCE_MS = 250
const DESKTOP_RESULTS_LIMIT = 5
const MOBILE_RESULTS_LIMIT = 3

export type UseNavbarProductSearchResult = {
  searchQuery: string
  setSearchQuery: (value: string) => void
  desktopResults: ProductCardData[]
  mobileResults: ProductCardData[]
  isSearching: boolean
  showSuggestions: boolean
  searchError: string | null
  desktopSearchRef: React.RefObject<HTMLDivElement | null>
  mobileSearchRef: React.RefObject<HTMLDivElement | null>
  handleSearch: () => void
  openSuggestionsIfQuery: () => void
  closeSuggestions: () => void
}

export default function useNavbarProductSearch(): UseNavbarProductSearchResult {
  const router = useRouter()
  const pathname = usePathname()
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<ProductCardData[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const desktopSearchRef = useRef<HTMLDivElement | null>(null)
  const mobileSearchRef = useRef<HTMLDivElement | null>(null)
  const requestIdRef = useRef(0)

  const handleSearch = () => {
    const query = searchQuery.trim()
    setIsSuggestionsOpen(false)

    if (!query) {
      if (pathname === '/listing') {
        router.replace('/listing')
      } else {
        router.push('/listing')
      }
      return
    }

    const params = new URLSearchParams({ query })
    const target = `/listing?${params.toString()}`
    if (pathname === '/listing') {
      router.replace(target)
    } else {
      router.push(target)
    }
  }

  const closeSuggestions = () => {
    setIsSuggestionsOpen(false)
  }

  const openSuggestionsIfQuery = () => {
    if (searchQuery.trim()) {
      setIsSuggestionsOpen(true)
    }
  }

  useEffect(() => {
    const query = searchQuery.trim()

    if (!query) {
      requestIdRef.current += 1
      setSearchResults([])
      setSearchError(null)
      setIsSearching(false)
      setIsSuggestionsOpen(false)
      return
    }

    const timer = window.setTimeout(async () => {
      const requestId = ++requestIdRef.current
      setIsSearching(true)
      setSearchError(null)

      try {
        const response = await autocompleteProducts({
          query,
          limit: DESKTOP_RESULTS_LIMIT,
        })

        if (requestId !== requestIdRef.current) {
          return
        }

        setSearchResults(response.products)
        setIsSuggestionsOpen(true)
      } catch (error) {
        if (requestId !== requestIdRef.current) {
          return
        }

        const message = error instanceof Error ? error.message : 'No se pudo completar la búsqueda'
        setSearchError(message)
        setSearchResults([])
        setIsSuggestionsOpen(false)
      } finally {
        if (requestId === requestIdRef.current) {
          setIsSearching(false)
        }
      }
    }, AUTOCOMPLETE_DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
    }
  }, [searchQuery])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      const clickedDesktop = desktopSearchRef.current?.contains(target)
      const clickedMobile = mobileSearchRef.current?.contains(target)

      if (!clickedDesktop && !clickedMobile) {
        setIsSuggestionsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  return {
    searchQuery,
    setSearchQuery,
    desktopResults: searchResults.slice(0, DESKTOP_RESULTS_LIMIT),
    mobileResults: searchResults.slice(0, MOBILE_RESULTS_LIMIT),
    isSearching,
    showSuggestions: isSuggestionsOpen && searchQuery.trim().length > 0,
    searchError,
    desktopSearchRef,
    mobileSearchRef,
    handleSearch,
    openSuggestionsIfQuery,
    closeSuggestions,
  }
}