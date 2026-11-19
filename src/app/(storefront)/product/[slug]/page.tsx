import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ProductCard from '@/components/storefront/ProductCard'
import ProductGallery from '@/components/storefront/ProductGallery'
import ProductInfoClient from '@/components/storefront/ProductInfoClient'
import ProductCharacteristics from '@/components/storefront/ProductCharacteristics'
import ProductDescription from '@/components/storefront/ProductDescription'
import ProductReviews from '@/components/storefront/ProductReviews'
import { createClient, isDemoMode } from '@/lib/supabase/server'
import { DynamicVariant } from '@/components/storefront/DynamicVariantSelector'
import type { Database } from '@/types/database.types'

type DemoProductDetail = {
  name: string
  sku: string
  price: number
  category: string
  description: string
  specifications: Record<string, string>
  variants: DynamicVariant[]
}

const DEMO_PRODUCTS: Record<string, DemoProductDetail> = {
  'aurora-everyday-tote': {
    name: 'Aurora Everyday Tote',
    sku: 'DEM-ACC-001',
    price: 42,
    category: 'Accesorios',
    description: 'Un tote versátil con diseño atemporal, compartimentos internos y acabados resistentes para el uso cotidiano.',
    specifications: {
      Material: 'Lienzo reciclado',
      Medidas: '38 × 32 × 12 cm',
      Interior: '2 compartimentos',
      Cuidado: 'Lavar a mano',
    },
    variants: [
      { id: 'demo-tote-sand', name: 'Arena', sku: 'DEM-ACC-001-SD', stock: 8, attributes: { Color: 'Arena' } },
      { id: 'demo-tote-black', name: 'Negro', sku: 'DEM-ACC-001-BK', stock: 5, attributes: { Color: 'Negro' } },
      { id: 'demo-tote-sage', name: 'Verde salvia', sku: 'DEM-ACC-001-SG', stock: 0, attributes: { Color: 'Verde salvia' } },
    ],
  },
  'linen-cloud-shirt': {
    name: 'Linen Cloud Shirt',
    sku: 'DEM-MOD-002',
    price: 36,
    category: 'Moda',
    description: 'Camisa ligera de corte relajado, pensada para combinar comodidad natural y una silueta limpia.',
    specifications: { Material: 'Lino premium', Corte: 'Relajado', Temporada: 'Todo el año', Cuidado: 'Lavado suave' },
    variants: [
      { id: 'demo-shirt-xs', name: 'XS Blanco', sku: 'DEM-MOD-002-XS', stock: 4, attributes: { Talla: 'XS', Color: 'Blanco' } },
      { id: 'demo-shirt-s', name: 'S Blanco', sku: 'DEM-MOD-002-S', stock: 8, attributes: { Talla: 'S', Color: 'Blanco' } },
      { id: 'demo-shirt-m', name: 'M Blanco', sku: 'DEM-MOD-002-M', stock: 12, attributes: { Talla: 'M', Color: 'Blanco' } },
      { id: 'demo-shirt-l', name: 'L Azul', sku: 'DEM-MOD-002-L', stock: 6, attributes: { Talla: 'L', Color: 'Azul' } },
    ],
  },
  'terra-ceramic-set': {
    name: 'Terra Ceramic Set',
    sku: 'DEM-HOG-003',
    price: 29,
    category: 'Hogar',
    description: 'Set cerámico artesanal para una mesa sencilla y acogedora.',
    specifications: { Piezas: '4', Material: 'Cerámica', Uso: 'Alimentos', Cuidado: 'Apto para lavavajillas' },
    variants: [
      { id: 'demo-terra-natural', name: 'Natural', sku: 'DEM-HOG-003-N', stock: 10, attributes: { Acabado: 'Natural' } },
      { id: 'demo-terra-terracotta', name: 'Terracota', sku: 'DEM-HOG-003-T', stock: 7, attributes: { Acabado: 'Terracota' } },
    ],
  },
  'glow-ritual-kit': {
    name: 'Glow Ritual Kit',
    sku: 'DEM-BIE-004',
    price: 24,
    category: 'Bienestar',
    description: 'Kit de cuidado diario con texturas suaves y aromas ligeros.',
    specifications: { Contenido: '3 productos', Tipo: 'Cuidado personal', Tamaño: 'Kit de viaje', Fragancia: 'Suave' },
    variants: [
      { id: 'demo-glow-lavender', name: 'Lavanda', sku: 'DEM-BIE-004-LV', stock: 9, attributes: { Aroma: 'Lavanda' } },
      { id: 'demo-glow-citrus', name: 'Cítrico', sku: 'DEM-BIE-004-CT', stock: 6, attributes: { Aroma: 'Cítrico' } },
    ],
  },
  'moss-daily-sneakers': {
    name: 'Moss Daily Sneakers',
    sku: 'DEM-MOD-005',
    price: 64,
    category: 'Moda',
    description: 'Sneakers ligeras diseñadas para moverte con comodidad todo el día.',
    specifications: { Suela: 'Caucho reciclado', Corte: 'Bajo', Interior: 'Textil', Cuidado: 'Limpieza seca' },
    variants: [
      { id: 'demo-moss-38', name: '38 Verde', sku: 'DEM-MOD-005-38', stock: 3, attributes: { Talla: '38', Color: 'Verde' } },
      { id: 'demo-moss-39', name: '39 Verde', sku: 'DEM-MOD-005-39', stock: 5, attributes: { Talla: '39', Color: 'Verde' } },
      { id: 'demo-moss-40', name: '40 Negro', sku: 'DEM-MOD-005-40', stock: 7, attributes: { Talla: '40', Color: 'Negro' } },
      { id: 'demo-moss-41', name: '41 Negro', sku: 'DEM-MOD-005-41', stock: 4, attributes: { Talla: '41', Color: 'Negro' } },
    ],
  },
  'nova-desk-lamp': {
    name: 'Nova Desk Lamp',
    sku: 'DEM-HOG-006',
    price: 48,
    category: 'Hogar',
    description: 'Lámpara compacta con luz cálida ajustable para escritorio o mesa de noche.',
    specifications: { Material: 'Aluminio', Luz: 'LED cálida', Potencia: '8 W', Alimentación: 'USB-C' },
    variants: [
      { id: 'demo-nova-sand', name: 'Arena', sku: 'DEM-HOG-006-SD', stock: 8, attributes: { Color: 'Arena' } },
      { id: 'demo-nova-graphite', name: 'Grafito', sku: 'DEM-HOG-006-GR', stock: 5, attributes: { Color: 'Grafito' } },
    ],
  },
}

const DEMO_REVIEWS = [
  { id: 1, author: 'María G.', rating: 5, date: 'hace 2 días', content: 'Excelente calidad y acabados cuidados. La variante elegida quedó perfecta.', avatar: 'MG' },
  { id: 2, author: 'Laura R.', rating: 4, date: 'hace 5 días', content: 'Muy buena experiencia visual y rápida entrega. Coincide con las fotos.', avatar: 'LR' },
  { id: 3, author: 'Andrea P.', rating: 5, date: 'hace 1 semana', content: 'El diseño es sencillo y funcional. Repetiría la compra sin dudas.', avatar: 'AP' },
]

export function generateStaticParams() {
  if (!isDemoMode()) {
    return []
  }

  return [
    { slug: 'aurora-everyday-tote' },
    { slug: 'linen-cloud-shirt' },
    { slug: 'terra-ceramic-set' },
    { slug: 'glow-ritual-kit' },
    { slug: 'moss-daily-sneakers' },
    { slug: 'nova-desk-lamp' },
  ]
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  await params
  const title = isDemoMode() ? 'Producto demo' : 'Detalle de producto'
  const description = isDemoMode()
    ? 'Vista de demostración de un producto del catálogo placeholder.'
    : 'Explora los detalles, variantes y disponibilidad de este producto.'

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
    },
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  if (isDemoMode()) {
    const demo = DEMO_PRODUCTS[slug] ?? DEMO_PRODUCTS['aurora-everyday-tote']
    const product = {
      id: `demo-${slug}`,
      name: demo.name,
      sku: demo.sku,
      slug,
      price_usd: demo.price,
      compare_price_usd: demo.price + 12,
      original_price_usd: demo.price + 12,
      image_url: '/logo.png',
      description: demo.description,
      specifications: demo.specifications,
      is_published: true,
      brand_id: 'demo-nucleo-brand',
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
    } as unknown as Database['public']['Tables']['product']['Row']
    const brand = {
      id: 'demo-nucleo-brand',
      name: 'Núcleo',
      is_active: true,
      show_in_storefront: true,
      primary_color: '#638b68',
      logo_url: null,
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
    } as unknown as Database['public']['Tables']['brand']['Row']

    return (
      <section className="mx-auto w-full max-w-7xl px-5 py-8">
        <nav className="mb-8 flex items-center gap-2 text-xs font-bold text-[#8A8A8A]">
          <Link href="/demo" className="transition-colors hover:text-(--primary)">Inicio</Link>
          <span>›</span>
          <span className="text-[#638b68]">{demo.category}</span>
          <span>›</span>
          <span className="text-[#111827]">{demo.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col gap-8">
            <ProductGallery
              images={[
                { id: 'demo-main', image_url: '/logo.png' },
                { id: 'demo-detail', image_url: '/favicon.png' },
              ]}
              discountBadge="-20%"
              shareTitle={demo.name}
            />
            <div className="hidden lg:block">
              <ProductCharacteristics specifications={demo.specifications} />
              <ProductDescription description={demo.description} />
              <ProductReviews reviews={DEMO_REVIEWS} />
            </div>
          </div>

          <div className="lg:sticky lg:top-24 h-fit">
            <ProductInfoClient
              product={product}
              brand={brand}
              variants={demo.variants}
              promotion={null}
              totalStock={demo.variants.reduce((sum, variant) => sum + variant.stock, 0)}
            />

            <div className="mt-10 lg:hidden">
              <ProductCharacteristics specifications={demo.specifications} />
              <ProductDescription description={demo.description} />
              <ProductReviews reviews={DEMO_REVIEWS} />
            </div>
          </div>
        </div>
      </section>
    )
  }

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
  const relatedIds: string[] = []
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
      .select('id')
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

  const relatedIdsLocal = (relatedRes.data ?? []).map((r: { id: string }) => r.id)

  // 1.3: stock agregado para los productos relacionados
  const relatedStockRes = relatedIdsLocal.length
    ? await supabase
        .from('product_variant')
        .select('product_id, stock')
        .in('product_id', relatedIdsLocal)
    : { data: [] as Array<{ product_id: string; stock: number | null }> }

  const relatedStock = new Map<string, number>()
  for (const row of relatedStockRes.data ?? []) {
    if (!row.product_id) continue
    relatedStock.set(
      row.product_id,
      (relatedStock.get(row.product_id) ?? 0) + Number(row.stock ?? 0),
    )
  }

  // Re-fetch full related rows so ProductCard receives every column it needs.
  const relatedFullRes = relatedIdsLocal.length
    ? await supabase
        .from('product')
        .select('*')
        .in('id', relatedIdsLocal)
        .order('created_at', { ascending: false })
    : { data: [] }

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
            <ProductDescription description={product.description} />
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
            totalStock={variants.reduce((sum, v) => sum + (v.stock ?? 0), 0)}
          />
          
          {/* Detalles para Móvil */}
          <div className="mt-10 lg:hidden">
            <ProductCharacteristics specifications={product.specifications} />
            <ProductDescription description={product.description} />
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
          {(relatedFullRes.data ?? []).map((item) => (
            <ProductCard
              key={item.id}
              product={item}
              outOfStock={(relatedStock.get(item.id) ?? 0) <= 0}
            />
          ))}
        </div>
      </section>
    </section>
  )
}
