import { getPromotionBanners, getPromotionCards } from '@/actions/promotions'
import PromotionsHubClient from '@/components/admin/PromotionsHubClient'

export default async function AdminPromotionsPage() {
	const [bannersResult, cardsResult] = await Promise.allSettled([
		getPromotionBanners(),
		getPromotionCards(),
	])

	const banners = bannersResult.status === 'fulfilled' ? bannersResult.value : []
	const cards = cardsResult.status === 'fulfilled' ? cardsResult.value : []
	const loadErrorMessages = [
		bannersResult.status === 'rejected' ? 'No se pudieron cargar los banners del hero.' : null,
		cardsResult.status === 'rejected' ? 'No se pudieron cargar las tarjetas de promoción.' : null,
	].filter(Boolean)

	return (
		<div className="mx-auto max-w-7xl">
			<PromotionsHubClient banners={banners} cards={cards} loadError={loadErrorMessages.join(' ')} />
		</div>
	)
}