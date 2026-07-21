-- Add cost (base purchase) price columns used for net profit metrics.
ALTER TABLE public.product
  ADD COLUMN IF NOT EXISTS cost_usd DECIMAL(10, 2) NOT NULL DEFAULT 0;

ALTER TABLE public.product_variant
  ADD COLUMN IF NOT EXISTS cost_usd DECIMAL(10, 2) NOT NULL DEFAULT 0;

NOTIFY pgrst, 'reload schema';