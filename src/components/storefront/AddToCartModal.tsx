'use client'

import { ReactNode, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Minus, Plus, ShoppingCart } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import DynamicVariantSelector, { DynamicVariant } from './DynamicVariantSelector'
import { createClient } from '@/lib/supabase/client'
import { useCartStore } from '@/store/cartStore'
import useCurrencyDisplay from '@/hooks/useCurrencyDisplay'
import { Database } from '@/types/database.types'

type Product = Database['public']['Tables']['product']['Row']

type AddToCartModalProps = {
	product: Product
	isOpen: boolean
	onClose: () => void
	initialVariant?: DynamicVariant | null
}

type AddToCartActionProps = {
	product: Product
	label: string
	className: string
	icon?: ReactNode
	initialVariant?: DynamicVariant | null
	// 1.3: cuando viene del ProductCard con outOfStock=true, deshabilitamos
	// el trigger para que ni abra el modal ni agregue al carrito.
	disabled?: boolean
}

function AddToCartModal({ product, isOpen, onClose, initialVariant = null }: AddToCartModalProps) {
	const addItem = useCartStore((state) => state.addItem)
	const { formatPrice } = useCurrencyDisplay()
	const [variants, setVariants] = useState<DynamicVariant[]>([])
	const [selectedVariant, setSelectedVariant] = useState<DynamicVariant | null>(initialVariant)
	const [quantity, setQuantity] = useState(1)
	const [isLoading, setIsLoading] = useState(false)
	const [loadError, setLoadError] = useState<string | null>(null)

	const hasVariants = variants.length > 0
	const priceAdjustment = selectedVariant?.price_adjustment ?? 0
	const currentPrice = useMemo(() => Number(product.price_usd) + priceAdjustment, [product.price_usd, priceAdjustment])
	const currentStock = selectedVariant ? selectedVariant.stock : null
	const isOutOfStock = selectedVariant ? selectedVariant.stock <= 0 : false
	const canAdd = hasVariants ? Boolean(selectedVariant) && !isOutOfStock : true

	useEffect(() => {
		if (!isOpen) {
			return
		}

		const loadVariants = async () => {
			setIsLoading(true)
			setLoadError(null)
			setQuantity(1)
			setSelectedVariant(initialVariant ?? null)

			const supabase = createClient()
			const { data, error } = await supabase
				.from('product_variant')
				.select('id, name, sku, stock, attributes, price_adjustment')
				.eq('product_id', product.id)
				.order('created_at', { ascending: true })

			if (error) {
				setLoadError('No se pudieron cargar las variantes.')
				setVariants([])
				setIsLoading(false)
				return
			}

			const nextVariants = (data ?? []).map((variant) => ({
				id: variant.id,
				name: variant.name,
				sku: variant.sku,
				stock: variant.stock,
				price_adjustment: variant.price_adjustment,
				attributes: variant.attributes as Record<string, string> | null,
			})) as DynamicVariant[]

			setVariants(nextVariants)

			if (initialVariant) {
				const matchingInitial = nextVariants.find((variant) => variant.id === initialVariant.id)
				setSelectedVariant(matchingInitial ?? null)
			} else if (nextVariants.length === 1) {
				setSelectedVariant(nextVariants[0])
			}

			setIsLoading(false)
		}

		void loadVariants()
	}, [isOpen, initialVariant, product.id])

	// El reset de estado al cerrar se hacía aquí con setState en el cuerpo del
	// effect, lo cual disparaba re-renders innecesarios (warning de React
	// Compiler). El primer effect ya resetea quantity y selectedVariant al
	// reabrir, así que no hace falta limpiar al cerrar: el state se
	// sobrescribe la próxima vez que el modal abra.

	const incrementQuantity = () => {
		setQuantity((previous) => {
			if (currentStock !== null && currentStock > 0) {
				return Math.min(previous + 1, currentStock)
			}

			return previous + 1
		})
	}

	const decrementQuantity = () => {
		setQuantity((previous) => Math.max(1, previous - 1))
	}

	const handleAddToCart = () => {
		if (!canAdd) {
			return
		}

		// 1.1: pasamos el stock de la variante al store para que pueda
		// bloquear el add cuando el stock está agotado o la cantidad pedida
		// más lo que ya hay en el carrito lo supera.
		const variantForStore =
			selectedVariant && selectedVariant.id !== 'base'
				? { ...selectedVariant, stock: selectedVariant.stock }
				: null

		addItem(product, quantity, variantForStore)
		onClose()
	}

	const modalContent = (
		<Modal isOpen={isOpen} onClose={onClose} title="Agregar al carrito">
			<div className="space-y-6">
				<div className="flex items-start gap-4 rounded-3xl border border-[#e5e7eb] bg-[#f9fafb] p-4">
					<div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white">
						{product.image_url ? (
							// eslint-disable-next-line @next/next/no-img-element
							<img src={product.image_url} alt={product.name} className="h-full w-full object-contain p-2" />
						) : (
							<ShoppingCart className="h-8 w-8 text-[#9ca3af]" />
						)}
					</div>
					<div className="min-w-0 flex-1">
						<p className="text-xs font-semibold uppercase tracking-wide text-[#8a8a8a]">{product.sku}</p>
						<h3 className="mt-1 line-clamp-2 text-lg font-black leading-tight text-[#111827]">{product.name}</h3>
						<div className="mt-2 flex items-center gap-2">
							<span className="text-2xl font-black text-[#111827]">{formatPrice(currentPrice)}</span>
							{priceAdjustment !== 0 ? (
								<span className="rounded-full bg-[#E8F8EE] px-2.5 py-0.5 text-xs font-bold text-[#16a34a]">
									{priceAdjustment > 0 ? '+' : '-'}{formatPrice(Math.abs(priceAdjustment))}
								</span>
							) : null}
						</div>
					</div>
				</div>

				{isLoading ? (
					<div className="rounded-3xl border border-dashed border-[#d1d5db] bg-white p-5 text-sm text-[#6b7280]">
						Cargando variantes...
					</div>
				) : loadError ? (
					<div className="rounded-3xl border border-[#fecaca] bg-[#fef2f2] p-5 text-sm font-medium text-[#b91c1c]">
						{loadError}
					</div>
				) : hasVariants ? (
					<DynamicVariantSelector variants={variants} onVariantSelect={setSelectedVariant} />
				) : (
					<div className="rounded-3xl border border-dashed border-[#d1d5db] bg-white p-5 text-sm text-[#6b7280]">
						Este producto no tiene variantes. Se agregará directo al carrito.
					</div>
				)}

				<div className="flex items-center justify-between gap-4 rounded-3xl border border-[#e5e7eb] bg-white p-4">
					<div>
						<p className="text-sm font-bold text-[#111827]">Cantidad</p>
						<p className="text-xs text-[#6b7280]">
							{currentStock !== null
								? isOutOfStock
									? 'Sin stock disponible'
									: `Stock disponible: ${currentStock}`
								: 'Puedes seleccionar la cantidad que necesites'}
						</p>
					</div>
					<div className="inline-flex items-center overflow-hidden rounded-2xl border-2 border-(--border) bg-white">
						<button
							type="button"
							disabled={quantity <= 1}
							onClick={decrementQuantity}
							className="inline-flex h-11 w-11 items-center justify-center text-[#4A4A4A] transition-colors hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-30"
						>
							<Minus className="h-4 w-4" />
						</button>
						<span className="inline-flex h-11 min-w-12 items-center justify-center px-2 text-sm font-black text-[#111827]">{quantity}</span>
						<button
							type="button"
							disabled={currentStock !== null ? quantity >= currentStock : false}
							onClick={incrementQuantity}
							className="inline-flex h-11 w-11 items-center justify-center text-[#4A4A4A] transition-colors hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-30"
						>
							<Plus className="h-4 w-4" />
						</button>
					</div>
				</div>

				{selectedVariant && (
					<div className="flex items-center justify-between rounded-3xl border border-[#e5e7eb] bg-[#f9fafb] px-4 py-3 text-sm">
						<div className="flex items-center gap-2 font-semibold text-[#111827]">
							{isOutOfStock ? (
								<>
									<AlertTriangle className="h-4 w-4 text-[#ef4444]" />
									Sin stock
								</>
							) : (
								<>
									<ShoppingCart className="h-4 w-4 text-[#10b981]" />
									Variante lista para agregar
								</>
							)}
						</div>
						{selectedVariant.sku ? (
							<span className="text-xs font-bold uppercase tracking-wide text-[#6b7280]">SKU: {selectedVariant.sku}</span>
						) : null}
					</div>
				)}

				<button
					type="button"
					onClick={handleAddToCart}
					disabled={!canAdd || isOutOfStock}
					className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-(--primary) text-sm font-bold text-white shadow-sm transition-all hover:bg-(--primary-dark) disabled:cursor-not-allowed disabled:opacity-50 disabled:grayscale"
				>
					<ShoppingCart className="h-4 w-4" />
					Agregar al carrito
				</button>
			</div>
		</Modal>
	)

	if (typeof window === 'undefined') {
		return modalContent
	}

	return createPortal(modalContent, document.body)
}

export default function AddToCartAction({
	product,
	label,
	className,
	icon,
	initialVariant = null,
	disabled = false,
}: AddToCartActionProps) {
	const addItem = useCartStore((state) => state.addItem)
	const [isOpen, setIsOpen] = useState(false)
	const [isCheckingVariants, setIsCheckingVariants] = useState(false)
	const [knownHasVariants, setKnownHasVariants] = useState<boolean | null>(null)

	const handleTriggerClick = async () => {
		if (disabled) return
		if (knownHasVariants === false) {
			addItem(product, 1, initialVariant && initialVariant.id !== 'base' ? initialVariant : null)
			return
		}

		if (knownHasVariants === true) {
			setIsOpen(true)
			return
		}

		setIsCheckingVariants(true)
		const supabase = createClient()
		const { data, error } = await supabase.from('product_variant').select('id').eq('product_id', product.id).limit(1)
		setIsCheckingVariants(false)

		if (error) {
			setKnownHasVariants(true)
			setIsOpen(true)
			return
		}

		if ((data ?? []).length === 0) {
			setKnownHasVariants(false)
			addItem(product, 1, initialVariant && initialVariant.id !== 'base' ? initialVariant : null)
			return
		}

		setKnownHasVariants(true)
		setIsOpen(true)
	}

	return (
		<>
			<button
				type="button"
				onClick={() => void handleTriggerClick()}
				disabled={isCheckingVariants || disabled}
				className={className}
			>
				{icon}
				{label}
			</button>
			<AddToCartModal
				product={product}
				isOpen={isOpen}
				onClose={() => setIsOpen(false)}
				initialVariant={initialVariant}
			/>
		</>
	)
}