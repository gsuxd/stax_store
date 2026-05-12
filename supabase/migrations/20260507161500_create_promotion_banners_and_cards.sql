-- Promotions content tables for storefront marketing sections
-- 1) promotion_banners: hero slides
-- 2) promotion_cards: middle section cards

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.promotion_banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  image_url TEXT NOT NULL,
  link_url TEXT,
  discount_badge TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.promotion_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  image_url TEXT NOT NULL,
  link_url TEXT,
  type TEXT NOT NULL CHECK (type IN ('discount', 'brand', 'category')),
  discount_badge TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Keep updated_at in sync
CREATE OR REPLACE FUNCTION public.set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_promotion_banners_updated_at ON public.promotion_banners;
CREATE TRIGGER trg_promotion_banners_updated_at
BEFORE UPDATE ON public.promotion_banners
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_promotion_cards_updated_at ON public.promotion_cards;
CREATE TRIGGER trg_promotion_cards_updated_at
BEFORE UPDATE ON public.promotion_cards
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at_timestamp();

ALTER TABLE public.promotion_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotion_cards ENABLE ROW LEVEL SECURITY;

-- Public read
DROP POLICY IF EXISTS "Public read promotion_banners" ON public.promotion_banners;
CREATE POLICY "Public read promotion_banners"
ON public.promotion_banners
FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Public read promotion_cards" ON public.promotion_cards;
CREATE POLICY "Public read promotion_cards"
ON public.promotion_cards
FOR SELECT
USING (true);

-- Admin write (authenticated admin_profile)
DROP POLICY IF EXISTS "Admins insert promotion_banners" ON public.promotion_banners;
CREATE POLICY "Admins insert promotion_banners"
ON public.promotion_banners
FOR INSERT
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

DROP POLICY IF EXISTS "Admins update promotion_banners" ON public.promotion_banners;
CREATE POLICY "Admins update promotion_banners"
ON public.promotion_banners
FOR UPDATE
USING (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

DROP POLICY IF EXISTS "Admins delete promotion_banners" ON public.promotion_banners;
CREATE POLICY "Admins delete promotion_banners"
ON public.promotion_banners
FOR DELETE
USING (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

DROP POLICY IF EXISTS "Admins insert promotion_cards" ON public.promotion_cards;
CREATE POLICY "Admins insert promotion_cards"
ON public.promotion_cards
FOR INSERT
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

DROP POLICY IF EXISTS "Admins update promotion_cards" ON public.promotion_cards;
CREATE POLICY "Admins update promotion_cards"
ON public.promotion_cards
FOR UPDATE
USING (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

DROP POLICY IF EXISTS "Admins delete promotion_cards" ON public.promotion_cards;
CREATE POLICY "Admins delete promotion_cards"
ON public.promotion_cards
FOR DELETE
USING (
  EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

NOTIFY pgrst, 'reload schema';
