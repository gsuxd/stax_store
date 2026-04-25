ALTER TABLE public.product 
ADD COLUMN created_at TIMESTAMPTZ DEFAULT now();

-- Y avisamos a la caché de nuevo:
NOTIFY pgrst, 'reload schema';