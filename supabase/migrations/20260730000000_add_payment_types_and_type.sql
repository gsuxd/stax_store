-- Add payment type configuration columns to global_settings
ALTER TABLE public.global_settings
  ADD COLUMN IF NOT EXISTS payment_types_usd jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS payment_types_ves jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Add payment_type column to sale
ALTER TABLE public.sale
  ADD COLUMN IF NOT EXISTS payment_type text;

NOTIFY pgrst, 'reload schema';
