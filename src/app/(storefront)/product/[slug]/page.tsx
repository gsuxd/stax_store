import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ProductCard from '@/components/storefront/ProductCard'
import ProductGallery from '@/components/storefront/ProductGallery'
import ProductInfoClient from '@/components/storefront/ProductInfoClient'
import ProductCharacteristics from '@/components/storefront/ProductCharacteristics'
import ProductReviews from '@/components/storefront/ProductReviews'
import { createClient } from '@/lib/supabase/server'
import { DynamicVariant } from '@/components/storefront/DynamicVariantSelector'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()

  const { data: product } = await supabase
    .from('product')
    .select('name, description, image_url, price_usd')
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle()

  if (!product) {
    return { title: 'Producto no encontrado' }
  }

  const title = product.name
  const description = product.description?.slice(0, 160) ?? `${product.name} — $${Number(product.price_usd).toFixed(2)} USD. Disponible en Shop Stax.`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      images: product.image_url ? [{ url: product.image_url, width: 800, height: 800, alt: product.name }] : [],
    },
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()

  // 1. Obtener producto base con marca y categorías
  const { data: product } = await supabase
    .from('product')
    .select(`
      *,
      brand (*),
      product_category (
        category (*)
      )
    `)
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle()

  if (!product) {
    notFound()
  }

  // 2. Preparar IDs para consultas paralelas
  const brandId = product.brand_id
  const categoryIds = product.product_category?.map((pc: any) => pc.category_id) || []

  // 3. Consultas paralelas: Imágenes, Variantes, Relacionados y Promociones
  const [imagesRes, variantsRes, relatedRes, promotionsRes] = await Promise.all([
    supabase
      .from('product_image')
      .select('*')
      .eq('product_id', product.id)
      .order('display_order'),
    supabase
      .from('product_variant')
      .select('*')
      .eq('product_id', product.id),
    supabase
      .from('product')
      .select('*')
      .eq('is_published', true)
      .neq('id', product.id)
      .limit(4),
    supabase
      .from('promotion')
      .select('*')
      .eq('is_active', true)
      .or(`target_id.eq.${product.id},target_id.in.(${categoryIds.join(',')}),target_id.eq.${brandId}`)
  ])

  // 4. Procesar resultados
  const images = imagesRes.data || []
  const variants = (variantsRes.data || []).map(v => ({
    id: v.id,
    name: v.name,
    sku: v.sku,
    stock: v.stock,
    price_adjustment: v.price_adjustment,
    attributes: v.attributes as Record<string, string> | null,
  })) as DynamicVariant[]

  // Tomar la primera promoción válida (si hay varias)
  const activePromotion = (promotionsRes.data || []).length > 0 ? (promotionsRes.data || [])[0] : null

  // Preparar galería de imágenes
  const allImages = images.length > 0 
    ? images.map(img => ({ id: img.id, image_url: img.image_url }))
    : [{ id: 'main', image_url: product.image_url || '/placeholder.svg' }]

  // Lógica de navegación (breadcrumbs) - usa la marca
  const brandName = product.brand?.name

  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-8">
      {/* Breadcrumbs */}
      <nav className="mb-8 flex items-center gap-2 text-xs font-bold text-[#8A8A8A]">
        <Link href="/" className="transition-colors hover:text-(--primary)">Inicio</Link>
        <span>›</span>
        {brandName && (
          <>
            <Link href={`/listing?brand=${product.brand_id}`} className="transition-colors hover:text-(--primary)">
              {brandName}
            </Link>
            <span>›</span>
          </>
        )}
        <span className="text-[#111827]">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Columna Izquierda: Galería y Detalles */}
        <div className="flex flex-col gap-8">
          <ProductGallery images={allImages} shareTitle={product.name} />
          
          <div className="hidden lg:block">
            <ProductCharacteristics specifications={product.specifications} />
            <ProductReviews />
          </div>
        </div>

        {/* Columna Derecha: Información y Compra */}
        <div className="lg:sticky lg:top-24 h-fit">
          <ProductInfoClient 
            product={product as any} 
            brand={product.brand as any} 
            variants={variants} 
            promotion={activePromotion as any}
          />
          
          {/* Detalles para Móvil */}
          <div className="mt-10 lg:hidden">
            <ProductCharacteristics specifications={product.specifications} />
            <ProductReviews />
          </div>
        </div>
      </div>

      {/* Productos Relacionados */}
      <section className="mt-20">
        <div className="mb-6 flex items-center justify-between">
          <h2 style={{ fontFamily: 'var(--font-display)' }} className="text-2xl font-black tracking-tight text-[#111827]">
            También te puede gustar
          </h2>
          <Link href="/listing" className="text-sm font-bold text-(--primary) hover:underline">
            Ver todo ›
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(relatedRes.data ?? []).map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </section>
  )
}
