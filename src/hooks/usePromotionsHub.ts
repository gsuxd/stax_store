'use client'

import { useEffect, useMemo, useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter } from 'next/navigation'

export default function usePromotionsHub({ banners, cards, promotions, products, categories, brands, loadError = null }: any) {
  const [activeTab, setActiveTab] = useState<'banners' | 'cards' | 'offers'>('banners')
  const [toast, setToastState] = useState<any | null>(null)
  const [bannerItems, setBannerItems] = useState(banners)
  const [cardItems, setCardItems] = useState(cards)
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false)
  const [bannerInitialValues, setBannerInitialValues] = useState<any | null>(null)
  const [isCardModalOpen, setIsCardModalOpen] = useState(false)
  const [cardInitialValues, setCardInitialValues] = useState<any | null>(null)
  const router = useRouter()
  const supabase = useMemo(() => createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!), [])

  useEffect(() => {
    setBannerItems(banners)
  }, [banners])

  useEffect(() => {
    setCardItems(cards)
  }, [cards])

  const setToast = (nextToast: any) => {
    setToastState(nextToast)
    window.setTimeout(() => setToastState(null), 3000)
  }

  const refresh = () => router.refresh()

  const uploadPromotionImage = async (file: File, scope: 'banners' | 'cards') => {
    const PROMOTION_BUCKET = 'products'
    const extension = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
    const randomSuffix = Math.random().toString(36).slice(2, 10)
    const fileName = `promotions/${scope}/${Date.now()}-${randomSuffix}.${extension}`
    const { error: uploadError } = await supabase.storage.from(PROMOTION_BUCKET).upload(fileName, file, { upsert: false })
    if (uploadError) throw new Error(`No se pudo subir la imagen: ${uploadError.message}`)
    const { data } = supabase.storage.from(PROMOTION_BUCKET).getPublicUrl(fileName)
    return data.publicUrl
  }

  useEffect(() => {
    if (!loadError) return
    setToast({ tone: 'error', message: loadError })
  }, [loadError])

  return {
    activeTab,
    setActiveTab,
    toast,
    setToast,
    bannerItems,
    setBannerItems,
    cardItems,
    setCardItems,
    isBannerModalOpen,
    setIsBannerModalOpen,
    bannerInitialValues,
    setBannerInitialValues,
    isCardModalOpen,
    setIsCardModalOpen,
    cardInitialValues,
    setCardInitialValues,
    refresh,
    uploadPromotionImage,
  }
}
