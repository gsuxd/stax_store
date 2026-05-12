ALTER TABLE public.product 
ADD COLUMN IF NOT EXISTS specifications JSONB DEFAULT '{}'::jsonb;
