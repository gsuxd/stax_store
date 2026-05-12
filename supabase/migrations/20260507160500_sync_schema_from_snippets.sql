-- Sync migration: align tracked migrations with the schema currently reflected in
-- src/types/database.types.ts and historical snippet changes.

-- Extensions used by defaults in snippet-created objects
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- brand adjustments
-- -----------------------------------------------------------------------------
ALTER TABLE public.brand
  ADD COLUMN IF NOT EXISTS logo_url TEXT,
  ADD COLUMN IF NOT EXISTS primary_color TEXT DEFAULT '#0047AB',
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

-- -----------------------------------------------------------------------------
-- category adjustments
-- -----------------------------------------------------------------------------
ALTER TABLE public.category
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;

-- -----------------------------------------------------------------------------
-- product adjustments
-- -----------------------------------------------------------------------------
ALTER TABLE public.product
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS specifications JSONB DEFAULT '{}'::jsonb;

-- -----------------------------------------------------------------------------
-- product_category (many-to-many) and migration from legacy category_id
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_category (
  product_id UUID REFERENCES public.product(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.category(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, category_id)
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'product'
      AND column_name = 'category_id'
  ) THEN
    INSERT INTO public.product_category (product_id, category_id)
    SELECT id, category_id
    FROM public.product
    WHERE category_id IS NOT NULL
    ON CONFLICT (product_id, category_id) DO NOTHING;

    ALTER TABLE public.product DROP COLUMN category_id;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- product_variant
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_variant (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.product(id) ON DELETE CASCADE,
  name TEXT,
  sku TEXT UNIQUE,
  stock INTEGER NOT NULL DEFAULT 0,
  price_adjustment DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  attributes JSONB DEFAULT '{}'::jsonb
);

ALTER TABLE public.product_variant
  ADD COLUMN IF NOT EXISTS attributes JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

ALTER TABLE public.product_variant
  DROP COLUMN IF EXISTS size,
  DROP COLUMN IF EXISTS color;

-- -----------------------------------------------------------------------------
-- product_image
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_image (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.product(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- sale status enum + sale.status
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  CREATE TYPE public.sale_status AS ENUM ('pendiente', 'pagado', 'enviado', 'completado', 'cancelado');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE public.sale
  ADD COLUMN IF NOT EXISTS status public.sale_status DEFAULT 'pendiente';

-- -----------------------------------------------------------------------------
-- sale_item
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sale_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID REFERENCES public.sale(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.product(id),
  variant_id UUID REFERENCES public.product_variant(id),
  quantity INTEGER NOT NULL,
  unit_price_usd NUMERIC NOT NULL
);

-- -----------------------------------------------------------------------------
-- RLS enablement for new tables
-- -----------------------------------------------------------------------------
ALTER TABLE public.product_category ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variant ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_image ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_item ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- RLS policies for product table writes (explicit policies)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins insertan productos" ON public.product;
CREATE POLICY "Admins insertan productos"
ON public.product
FOR INSERT
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

DROP POLICY IF EXISTS "Admins actualizan productos" ON public.product;
CREATE POLICY "Admins actualizan productos"
ON public.product
FOR UPDATE
USING (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

DROP POLICY IF EXISTS "Admins eliminan productos" ON public.product;
CREATE POLICY "Admins eliminan productos"
ON public.product
FOR DELETE
USING (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

-- -----------------------------------------------------------------------------
-- RLS policies for product_category
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Lectura publica categorias" ON public.product_category;
CREATE POLICY "Lectura publica categorias"
ON public.product_category
FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Admins gestionan categorias" ON public.product_category;
CREATE POLICY "Admins gestionan categorias"
ON public.product_category
FOR ALL
USING (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

-- -----------------------------------------------------------------------------
-- RLS policies for product_variant
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Lectura publica de variantes" ON public.product_variant;
CREATE POLICY "Lectura publica de variantes"
ON public.product_variant
FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Admins gestionan variantes" ON public.product_variant;
CREATE POLICY "Admins gestionan variantes"
ON public.product_variant
FOR ALL
USING (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

-- -----------------------------------------------------------------------------
-- RLS policies for product_image
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Imagenes publicas en galeria" ON public.product_image;
CREATE POLICY "Imagenes publicas en galeria"
ON public.product_image
FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Solo admins modifican galeria" ON public.product_image;
CREATE POLICY "Solo admins modifican galeria"
ON public.product_image
FOR ALL
USING (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

-- -----------------------------------------------------------------------------
-- RLS policies for sale_item
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins gestionan sale_item" ON public.sale_item;
CREATE POLICY "Admins gestionan sale_item"
ON public.sale_item
FOR ALL
USING (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

-- Refresh PostgREST schema cache when using Supabase API
NOTIFY pgrst, 'reload schema';
