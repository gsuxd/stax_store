import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useCartStore } from '@/store/cartStore'
import { useNavbarStore } from '@/store/navbarStore'

export default function useNavbarLogic() {
  const [supabase] = useState(() => createClient())
  const cartItems = useCartStore((state) => state.items)
  const lastAddedAt = useCartStore((state) => state.lastAddedAt)
  const isCartPreviewOpen = useNavbarStore((state) => state.isCartPreviewOpen)
  const openCartPreview = useNavbarStore((state) => state.openCartPreview)
  const closeCartPreview = useNavbarStore((state) => state.closeCartPreview)
  const toggleCartPreview = useNavbarStore((state) => state.toggleCartPreview)

  const [openCurrency, setOpenCurrency] = useState(false)
  const [openProfile, setOpenProfile] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [cartPreviewMounted, setCartPreviewMounted] = useState(false)
  const [countPulse, setCountPulse] = useState(false)

  const cartMenuRef = useRef<HTMLDivElement | null>(null)
  const cartPreviewTimerRef = useRef<number | null>(null)
  const cartPreviewUnmountTimerRef = useRef<number | null>(null)
  const countPulseTimerRef = useRef<number | null>(null)

  useEffect(() => {
    let isMounted = true

    supabase.auth.getUser().then(({ data }) => {
      if (isMounted) {
        setIsAuthenticated(Boolean(data.user))
        setUser(data.user ?? null)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(Boolean(session?.user))
      setUser(session?.user ?? null)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [supabase])

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (cartMenuRef.current && !cartMenuRef.current.contains(event.target as Node)) {
        closeCartPreview()
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeCartPreview()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [closeCartPreview])

  useEffect(() => {
    if (!lastAddedAt) return

    openCartPreview()

    if (cartPreviewTimerRef.current) {
      window.clearTimeout(cartPreviewTimerRef.current)
    }

    cartPreviewTimerRef.current = window.setTimeout(() => {
      closeCartPreview()
      cartPreviewTimerRef.current = null
    }, 3000)

    return () => {
      if (cartPreviewTimerRef.current) {
        window.clearTimeout(cartPreviewTimerRef.current)
        cartPreviewTimerRef.current = null
      }
    }
  }, [lastAddedAt, closeCartPreview, openCartPreview])

  useEffect(() => {
    if (isCartPreviewOpen) {
      window.requestAnimationFrame(() => {
        setCartPreviewMounted(true)
      })

      if (cartPreviewUnmountTimerRef.current) {
        window.clearTimeout(cartPreviewUnmountTimerRef.current)
        cartPreviewUnmountTimerRef.current = null
      }

      return
    }

    if (!cartPreviewMounted) return

    if (cartPreviewUnmountTimerRef.current) {
      window.clearTimeout(cartPreviewUnmountTimerRef.current)
    }

    cartPreviewUnmountTimerRef.current = window.setTimeout(() => {
      setCartPreviewMounted(false)
      cartPreviewUnmountTimerRef.current = null
    }, 180)
  }, [cartPreviewMounted, isCartPreviewOpen])

  useEffect(() => {
    if (!lastAddedAt) return

    window.requestAnimationFrame(() => {
      setCountPulse(true)
    })

    if (countPulseTimerRef.current) {
      window.clearTimeout(countPulseTimerRef.current)
    }

    countPulseTimerRef.current = window.setTimeout(() => {
      setCountPulse(false)
      countPulseTimerRef.current = null
    }, 300)

    return () => {
      if (countPulseTimerRef.current) {
        window.clearTimeout(countPulseTimerRef.current)
        countPulseTimerRef.current = null
      }
    }
  }, [lastAddedAt])

  const cartItemsCount = cartItems.length
  const cartPreviewItems = cartItems.slice(0, 3)

  return {
    cartItems,
    cartItemsCount,
    cartPreviewItems,
    isCartPreviewOpen,
    openCartPreview,
    closeCartPreview,
    toggleCartPreview,
    openCurrency,
    setOpenCurrency,
    openProfile,
    setOpenProfile,
    isAuthenticated,
    user,
    cartPreviewMounted,
    countPulse,
    cartMenuRef,
  }
}
