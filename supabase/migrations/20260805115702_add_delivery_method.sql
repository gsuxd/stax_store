-- Delivery method enum + sale columns + config for national shipping companies

-- 1. Enum delivery_method
DO $$
BEGIN
  CREATE TYPE public.delivery_method AS ENUM ('nacional', 'delivery', 'pickup');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 2. Extend sale_status with listo_para_recoger
DO $$
BEGIN
  ALTER TYPE public.sale_status ADD VALUE IF NOT EXISTS 'listo_para_recoger';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 3. Sale columns
ALTER TABLE public.sale
  ADD COLUMN IF NOT EXISTS delivery_method public.delivery_method,
  ADD COLUMN IF NOT EXISTS national_carrier text,
  ADD COLUMN IF NOT EXISTS national_agency_address text,
  ADD COLUMN IF NOT EXISTS tracking_number text,
  ADD COLUMN IF NOT EXISTS motorizado_first_name text,
  ADD COLUMN IF NOT EXISTS motorizado_last_name text,
  ADD COLUMN IF NOT EXISTS pickup_ready_at timestamptz;

-- 4. Configurable national shipping companies (like payment types)
ALTER TABLE public.global_settings
  ADD COLUMN IF NOT EXISTS national_shipping_companies jsonb NOT NULL DEFAULT '[]'::jsonb;

NOTIFY pgrst, 'reload schema';
