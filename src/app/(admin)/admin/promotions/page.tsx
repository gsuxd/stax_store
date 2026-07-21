import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import { getPromotionBanners, getPromotionCards, getPromotions } from '@/actions/promotions'
import PromotionsHubClient from '@/components/admin/PromotionsHubClient'
import type { PromotionTargetOption } from '@/types/promotions'

export default async function AdminPromotionsPage() {
	const supabase = await createClient()

	const [bannersResult, cardsResult, promotionsResult, productsResult, categoriesResult, brandsResult] = await Promise.allSettled([
		getPromotionBanners(),
		getPromotionCards(),
		getPromotions(),
		supabase.from('product').select('id, name').eq('is_published', true).order('name', { ascending: true }),
		supabase.from('category').select('id, name').eq('is_active', true).order('name', { ascending: true }),
		supabase.from('brand').select('id, name').eq('is_active', true).order('name', { ascending: true }),
	])

	const banners = bannersResult.status === 'fulfilled' ? bannersResult.value : []
	const cards = cardsResult.status === 'fulfilled' ? cardsResult.value : []
	const promotions = promotionsResult.status === 'fulfilled' ? promotionsResult.value : []
	const products: PromotionTargetOption[] = productsResult.status === 'fulfilled' ? (productsResult.value.data ?? []).map((item) => ({ id: item.id, name: item.name })) : []
	const categories: PromotionTargetOption[] = categoriesResult.status === 'fulfilled' ? (categoriesResult.value.data ?? []).map((item) => ({ id: item.id, name: item.name })) : []
	const brands: PromotionTargetOption[] = brandsResult.status === 'fulfilled' ? (brandsResult.value.data ?? []).map((item) => ({ id: item.id, name: item.name })) : []

	if (bannersResult.status === 'rejected') logger.error('AdminPromotionsPage', 'Fallo getPromotionBanners', { error: (bannersResult.reason as Error)?.message })
	if (cardsResult.status === 'rejected') logger.error('AdminPromotionsPage', 'Fallo getPromotionCards', { error: (cardsResult.reason as Error)?.message })
	if (promotionsResult.status === 'rejected') logger.error('AdminPromotionsPage', 'Fallo getPromotions', { error: (promotionsResult.reason as Error)?.message })
	if (productsResult.status === 'rejected') logger.error('AdminPromotionsPage', 'Fallo products query', { error: (productsResult.reason as Error)?.message })
	if (categoriesResult.status === 'rejected') logger.error('AdminPromotionsPage', 'Fallo categories query', { error: (categoriesResult.reason as Error)?.message })
	if (brandsResult.status === 'rejected') logger.error('AdminPromotionsPage', 'Fallo brands query', { error: (brandsResult.reason as Error)?.message })
	const loadErrorMessages = [
		bannersResult.status === 'rejected' ? 'No se pudieron cargar los banners del hero.' : null,
		cardsResult.status === 'rejected' ? 'No se pudieron cargar las tarjetas de promoción.' : null,
		promotionsResult.status === 'rejected' ? 'No se pudieron cargar las ofertas.' : null,
		productsResult.status === 'rejected' ? 'No se pudieron cargar los productos.' : null,
		categoriesResult.status === 'rejected' ? 'No se pudieron cargar las categorías.' : null,
		brandsResult.status === 'rejected' ? 'No se pudieron cargar las marcas.' : null,
	].filter(Boolean)

	return (
		<div className="mx-auto max-w-7xl">
			<PromotionsHubClient banners={banners} cards={cards} promotions={promotions} products={products} categories={categories} brands={brands} loadError={loadErrorMessages.join(' ')} />
		</div>
	)
}