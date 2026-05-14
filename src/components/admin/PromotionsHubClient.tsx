'use client'

import type { Dispatch, DragEvent, SetStateAction } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { GripVertical, Pencil, Percent, Plus, Tag, Trash2 } from 'lucide-react'
import { deletePromotionBanner, deletePromotionCard, upsertPromotionBanner, upsertPromotionCard } from '@/actions/promotions'
import BannerEditorModal from '@/components/admin/BannerEditorModal'
import CardEditorModal from '@/components/admin/CardEditorModal'
import PromotionOffersEditor from '@/components/admin/PromotionOffersEditor'
import type { Promotion, PromotionBanner, PromotionCard, PromotionTargetOption } from '@/types/promotions'
import Link from 'next/link'

type PromotionTab = 'banners' | 'cards' | 'offers'

type ToastState = {
	tone: 'success' | 'error'
	message: string
}

const tabLabels: Record<PromotionTab, string> = {
	banners: 'Banners del Hero',
	cards: 'Tarjetas de Promoción',
	offers: 'Ofertas',
}

const PROMOTION_BUCKET = 'products'

function createPromotionFileName(scope: 'banners' | 'cards', file: File) {
	const extension = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
	const randomSuffix = Math.random().toString(36).slice(2, 10)
	return `promotions/${scope}/${Date.now()}-${randomSuffix}.${extension}`
}

function reorderById<T extends { id: string }>(items: T[], draggedId: string, targetId: string) {
	if (draggedId === targetId) return items

	const fromIndex = items.findIndex((item) => item.id === draggedId)
	const toIndex = items.findIndex((item) => item.id === targetId)

	if (fromIndex < 0 || toIndex < 0) return items

	const next = [...items]
	const [moved] = next.splice(fromIndex, 1)
	next.splice(toIndex, 0, moved)
	return next
}

function normalizeSortOrder<T extends { sort_order: number }>(items: T[]) {
	return items.map((item, index) => ({ ...item, sort_order: index }))
}

function getTypeBadge(type: PromotionCard['type']) {
	switch (type) {
		case 'discount':
			return {
				label: 'Descuento',
				icon: <Percent className="h-4 w-4" />,
				className: 'bg-[#f97316] text-white shadow-[0_10px_24px_rgba(249,115,22,0.24)]',
			}
		case 'brand':
			return {
				label: 'Marca',
				icon: <Tag className="h-4 w-4" />,
				className: 'bg-[#0f172a] text-white',
			}
		default:
			return {
				label: 'Categoría',
				icon: <Percent className="h-4 w-4" />,
				className: 'bg-[#0047ab] text-white shadow-[0_10px_24px_rgba(0,71,171,0.18)]',
			}
	}
}

function Toast({ toast }: { toast: ToastState | null }) {
	if (!toast) return null

	const toneClasses =
		toast.tone === 'success'
			? 'border-emerald-200 bg-emerald-50 text-emerald-800'
			: 'border-red-200 bg-red-50 text-red-800'

	return (
		<div className={`fixed right-4 top-4 z-50 rounded-2xl border px-4 py-3 text-sm font-medium shadow-[0_18px_40px_rgba(17,24,39,0.14)] ${toneClasses}`}>
			{toast.message}
		</div>
	)
}

function BannerEditor({
	banners,
	setBanners,
	setToast,
	refresh,
	openCreateModal,
	openEdit,
}: {
	banners: PromotionBanner[]
	setBanners: Dispatch<SetStateAction<PromotionBanner[]>>
	setToast: (toast: ToastState) => void
	refresh: () => void
	openCreateModal?: () => void
	openEdit?: (b: PromotionBanner) => void
}) {
	const [busyId, setBusyId] = useState<string | null>(null)
	const [draggingId, setDraggingId] = useState<string | null>(null)
	const bannersRef = useRef(banners)
	const sortedBanners = useMemo(() => [...banners].sort((a, b) => a.sort_order - b.sort_order), [banners])

	useEffect(() => {
		bannersRef.current = sortedBanners
	}, [sortedBanners])

	const persistOrder = async (orderedBanners: PromotionBanner[]) => {
		const normalized = normalizeSortOrder(orderedBanners)
		await Promise.all(
			normalized.map((banner) =>
				upsertPromotionBanner({
					id: banner.id,
					title: banner.title,
					subtitle: banner.subtitle,
					image_url: banner.image_url,
					link_url: banner.link_url,
					discount_badge: banner.discount_badge,
					sort_order: banner.sort_order,
					is_active: banner.is_active,
				}),
			),
		)
		setBanners(normalized)
		setToast({ tone: 'success', message: 'Orden de banners actualizado' })
		refresh()
	}

	const handleDragStart = (bannerId: string) => {
		setDraggingId(bannerId)
	}

	const handleDragOver = (event: DragEvent<HTMLElement>, targetId: string) => {
		event.preventDefault()
		if (!draggingId || draggingId === targetId) return

		setBanners((current) => {
			const next = reorderById(current, draggingId, targetId)
			bannersRef.current = next
			return next
		})
	}

	const handleDragEnd = () => {
		if (!draggingId) return
		setDraggingId(null)
		void persistOrder(bannersRef.current)
	}

	const handleDelete = async (banner: PromotionBanner) => {
		if (!window.confirm(`Eliminar banner "${banner.title}"?`)) return

		setBusyId(banner.id)
		try {
			await deletePromotionBanner(banner.id)
			setToast({ tone: 'success', message: 'Banner eliminado' })
			refresh()
		} catch (error) {
			setToast({ tone: 'error', message: error instanceof Error ? error.message : 'No se pudo eliminar el banner' })
		} finally {
			setBusyId(null)
		}
	}

	return (
		<div className="grid gap-6">
			<div className="space-y-4 rounded-3xl border border-[#e5e7eb] bg-white p-5 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div>
						<p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Lista actual</p>
						<h3 className="mt-1 text-lg font-black tracking-[-0.03em] text-[#111827]">Banners cargados</h3>
					</div>
					<button type="button" onClick={() => openCreateModal?.()} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition hover:border-[#0047ab] hover:text-[#0047ab]">
						<Plus className="h-4 w-4" />
						Nuevo banner
					</button>
				</div>

				<div className="space-y-3">
					{sortedBanners.length === 0 ? (
						<div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
							No hay banners activos todavía.
						</div>
					) : (
						sortedBanners.map((banner) => (
							<article
								key={banner.id}
								draggable
								onDragStart={() => handleDragStart(banner.id)}
								onDragOver={(event) => handleDragOver(event, banner.id)}
								onDragEnd={handleDragEnd}
								className={`flex gap-4 rounded-2xl border p-4 transition duration-200 ${draggingId === banner.id ? 'opacity-80 ring-2 ring-[#0047ab]/20' : 'border-[#e5e7eb] bg-[#f8fafc] hover:border-slate-300'}`}
							>
								<button type="button" className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 transition hover:border-[#0047ab]/20 hover:text-[#0047ab]" aria-label={`Arrastrar banner ${banner.title}`}>
									<GripVertical className="h-4 w-4" />
								</button>
								<div className="h-20 w-24 shrink-0 rounded-xl bg-slate-200 bg-cover bg-center" style={{ backgroundImage: `url(${banner.image_url})` }} />
								<div className="min-w-0 flex-1">
									<div className="flex flex-wrap items-center gap-2">
										<span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">Orden {banner.sort_order}</span>
										<span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${banner.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>{banner.is_active ? 'Activo' : 'Inactivo'}</span>
									</div>
									<h4 className="mt-2 truncate text-base font-bold text-[#111827]">{banner.title}</h4>
									{banner.subtitle ? <p className="mt-1 line-clamp-2 text-sm text-slate-500">{banner.subtitle}</p> : null}
									<div className="mt-3 flex flex-wrap gap-2">
										<button type="button" onClick={() => openEdit?.(banner)} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-[#0047ab]/25 hover:text-[#0047ab]">
											<Pencil className="h-3.5 w-3.5" />
											Editar
										</button>
										<button type="button" onClick={() => handleDelete(banner)} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:text-red-700" disabled={busyId === banner.id}>
											<Trash2 className="h-3.5 w-3.5" />
											{busyId === banner.id ? 'Eliminando...' : 'Eliminar'}
										</button>
									</div>
								</div>
							</article>
						))
					)}
				</div>
			</div>
		</div>
	)
}

function CardEditor({
	cards,
	setCards,
	setToast,
	refresh,
	openCreateModal,
	openEdit,
}: {
	cards: PromotionCard[]
	setCards: Dispatch<SetStateAction<PromotionCard[]>>
	setToast: (toast: ToastState) => void
	refresh: () => void
	openCreateModal?: () => void
	openEdit?: (card: PromotionCard) => void
}) {
	const [busyId, setBusyId] = useState<string | null>(null)
	const [draggingId, setDraggingId] = useState<string | null>(null)
	const cardsRef = useRef(cards)
	const sortedCards = useMemo(() => [...cards].sort((a, b) => a.sort_order - b.sort_order), [cards])

	useEffect(() => {
		cardsRef.current = sortedCards
	}, [sortedCards])

	const persistOrder = async (orderedCards: PromotionCard[]) => {
		const normalized = normalizeSortOrder(orderedCards)
		await Promise.all(
			normalized.map((card) =>
				upsertPromotionCard({
					id: card.id,
					title: card.title,
					subtitle: card.subtitle,
					image_url: card.image_url,
					link_url: card.link_url,
					type: card.type,
					discount_badge: card.discount_badge,
					sort_order: card.sort_order,
					is_active: card.is_active,
				}),
			),
		)
		setCards(normalized)
		setToast({ tone: 'success', message: 'Orden de tarjetas actualizado' })
		refresh()
	}

	const handleDragStart = (cardId: string) => {
		setDraggingId(cardId)
	}

	const handleDragOver = (event: DragEvent<HTMLElement>, targetId: string) => {
		event.preventDefault()
		if (!draggingId || draggingId === targetId) return

		setCards((current) => {
			const next = reorderById(current, draggingId, targetId)
			cardsRef.current = next
			return next
		})
	}

	const handleDragEnd = () => {
		if (!draggingId) return
		setDraggingId(null)
		void persistOrder(cardsRef.current)
	}

	const handleDelete = async (card: PromotionCard) => {
		if (!window.confirm(`Eliminar tarjeta "${card.title}"?`)) return

		setBusyId(card.id)
		try {
			await deletePromotionCard(card.id)
			setToast({ tone: 'success', message: 'Tarjeta eliminada' })
			refresh()
		} catch (error) {
			setToast({ tone: 'error', message: error instanceof Error ? error.message : 'No se pudo eliminar la tarjeta' })
		} finally {
			setBusyId(null)
		}
	}

	return (
		<div className="grid gap-6">
			<div className="space-y-4 rounded-3xl border border-[#e5e7eb] bg-white p-5 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div>
						<p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Lista actual</p>
						<h3 className="mt-1 text-lg font-black tracking-[-0.03em] text-[#111827]">Tarjetas cargadas</h3>
					</div>
					<button type="button" onClick={() => openCreateModal?.()} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition hover:border-[#0047ab] hover:text-[#0047ab]">
						<Plus className="h-4 w-4" />
						Nueva tarjeta
					</button>
				</div>

				<div className="space-y-3">
					{sortedCards.length === 0 ? (
						<div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
							No hay tarjetas activas todavía.
						</div>
					) : (
						sortedCards.map((card) => {
							const badgeMeta = getTypeBadge(card.type)

							return (
								<article
									key={card.id}
									draggable
									onDragStart={() => handleDragStart(card.id)}
									onDragOver={(event) => handleDragOver(event, card.id)}
									onDragEnd={handleDragEnd}
									className={`flex gap-4 rounded-2xl border p-4 transition duration-200 ${draggingId === card.id ? 'opacity-80 ring-2 ring-[#0047ab]/20' : 'border-[#e5e7eb] bg-[#f8fafc] hover:border-slate-300'}`}
								>
									<button type="button" className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 transition hover:border-[#0047ab]/20 hover:text-[#0047ab]" aria-label={`Arrastrar tarjeta ${card.title}`}>
										<GripVertical className="h-4 w-4" />
									</button>
									<div className="h-20 w-24 shrink-0 rounded-xl bg-slate-200 bg-cover bg-center" style={{ backgroundImage: `url(${card.image_url})` }} />
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">Orden {card.sort_order}</span>
											<span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${badgeMeta.className}`}>
												{badgeMeta.icon}
												{badgeMeta.label}
											</span>
											<span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${card.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>{card.is_active ? 'Activo' : 'Inactivo'}</span>
										</div>
										<h4 className="mt-2 truncate text-base font-bold text-[#111827]">{card.title}</h4>
										{card.subtitle ? <p className="mt-1 line-clamp-2 text-sm text-slate-500">{card.subtitle}</p> : null}
										<div className="mt-3 flex flex-wrap gap-2">
											<button type="button" onClick={() => openEdit?.(card)} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-[#0047ab]/25 hover:text-[#0047ab]">
												<Pencil className="h-3.5 w-3.5" />
												Editar
											</button>
											<button type="button" onClick={() => handleDelete(card)} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:text-red-700" disabled={busyId === card.id}>
												<Trash2 className="h-3.5 w-3.5" />
												{busyId === card.id ? 'Eliminando...' : 'Eliminar'}
											</button>
										</div>
									</div>
								</article>
							)
						})
					)}
				</div>
			</div>
		</div>
	)
}

type PromotionsHubClientProps = {
	banners: PromotionBanner[]
	cards: PromotionCard[]
	promotions: Promotion[]
	products: PromotionTargetOption[]
	categories: PromotionTargetOption[]
	brands: PromotionTargetOption[]
	loadError?: string | null
}

export default function PromotionsHubClient({ banners, cards, promotions, products, categories, brands, loadError = null }: PromotionsHubClientProps) {
	const [activeTab, setActiveTab] = useState<PromotionTab>('banners')
	const [toast, setToastState] = useState<ToastState | null>(null)
	const [bannerItems, setBannerItems] = useState(banners)
	const [cardItems, setCardItems] = useState(cards)
	const [isBannerModalOpen, setIsBannerModalOpen] = useState(false)
	const [bannerInitialValues, setBannerInitialValues] = useState<PromotionBanner | null>(null)
	const [isCardModalOpen, setIsCardModalOpen] = useState(false)
	const [cardInitialValues, setCardInitialValues] = useState<PromotionCard | null>(null)
	const router = useRouter()
	const supabase = useMemo(
		() => createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!),
		[],
	)

	useEffect(() => {
		setBannerItems(banners)
	}, [banners])

	useEffect(() => {
		setCardItems(cards)
	}, [cards])

	const setToast = (nextToast: ToastState) => {
		setToastState(nextToast)
		window.setTimeout(() => setToastState(null), 3000)
	}

	const refresh = () => {
		router.refresh()
	}

	const uploadPromotionImage = async (file: File, scope: 'banners' | 'cards') => {
		const fileName = createPromotionFileName(scope, file)
		const { error: uploadError } = await supabase.storage.from(PROMOTION_BUCKET).upload(fileName, file, { upsert: false })

		if (uploadError) {
			throw new Error(`No se pudo subir la imagen: ${uploadError.message}`)
		}

		const { data } = supabase.storage.from(PROMOTION_BUCKET).getPublicUrl(fileName)
		return data.publicUrl
	}

	useEffect(() => {
		if (!loadError) return
		setToast({ tone: 'error', message: loadError })
	}, [loadError])

	return (
		<section className="space-y-6">
			<Toast toast={toast} />

			<div className="rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)] lg:p-8">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div>
						<p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Promociones</p>
						<h2 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-2xl font-black tracking-[-0.04em] text-[#111827] sm:text-3xl">Gestión de promociones</h2>
						<p className="mt-3 max-w-2xl text-sm leading-6 text-[#6b7280]">Administra los banners principales y las tarjetas promocionales con edición en vivo, orden manual y acciones seguras.</p>
						<p className="mt-3 max-w-2xl text-sm leading-6 text-[#6b7280]">Para cada oferta, recomendamos acompañarla con un banner o una card si quieres que tenga más visibilidad en la portada.</p>
					</div>
					<div className="rounded-full border border-[#d1d5db] bg-[#f8fafc] px-3 py-1 text-xs font-semibold text-[#111827]">
						{banners.length} banners · {cards.length} tarjetas
					</div>
				</div>

				<div className="mt-5">
					<Link href="/offers" className="inline-flex items-center gap-2 rounded-xl border border-[#d3d3d3] bg-white px-4 py-2 text-sm font-semibold text-[#4A4A4A] transition hover:border-[#0047AB] hover:text-[#0047AB]">
						<Tag className="h-4 w-4" /> Ver ofertas en storefront
					</Link>
				</div>

				<div className="mt-6 flex flex-wrap gap-2 rounded-2xl bg-[#f8fafc] p-2">
					{(Object.keys(tabLabels) as PromotionTab[]).map((tab) => {
						const active = activeTab === tab
						return (
							<button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`inline-flex flex-1 items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold transition ${active ? 'bg-white text-[#0047ab] shadow-[0_10px_24px_rgba(17,24,39,0.06)]' : 'text-slate-500 hover:text-[#111827]'}`}>
								{tabLabels[tab]}
							</button>
						)
					})}
				</div>
			</div>

			{activeTab === 'banners' ? (
				<>
					<BannerEditor
						banners={bannerItems}
						setBanners={setBannerItems}
						setToast={setToast}
						refresh={refresh}
						openCreateModal={() => {
							setBannerInitialValues(null)
							setIsBannerModalOpen(true)
						}}
						openEdit={(banner) => {
							setBannerInitialValues(banner)
							setIsBannerModalOpen(true)
						}}
					/>

					<BannerEditorModal isOpen={isBannerModalOpen} onClose={() => setIsBannerModalOpen(false)} initialValues={bannerInitialValues} uploadPromotionImage={uploadPromotionImage} setToast={setToast} refresh={refresh} />
				</>
			) : activeTab === 'cards' ? (
				<>
					<CardEditor
						cards={cardItems}
						setCards={setCardItems}
						setToast={setToast}
						refresh={refresh}
						openCreateModal={() => {
							setCardInitialValues(null)
							setIsCardModalOpen(true)
						}}
						openEdit={(card) => {
							setCardInitialValues(card)
							setIsCardModalOpen(true)
						}}
					/>

					<CardEditorModal isOpen={isCardModalOpen} onClose={() => setIsCardModalOpen(false)} initialValues={cardInitialValues} uploadPromotionImage={uploadPromotionImage} setToast={setToast} refresh={refresh} />
				</>
			) : (
				<PromotionOffersEditor
					promotions={promotions}
					products={products}
					categories={categories}
					brands={brands}
					setToast={setToast}
					refresh={refresh}
				/>
			)}
		</section>
	)
}
