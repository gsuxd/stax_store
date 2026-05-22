'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { uploadPromotionImage as uploadPromotionImageAction } from '@/actions/promotions'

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
    return uploadPromotionImageAction(file, scope)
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
