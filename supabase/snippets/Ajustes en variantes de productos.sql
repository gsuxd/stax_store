-- Eliminar las columnas rígidas
ALTER TABLE public.product_variant 
DROP COLUMN IF EXISTS size,
DROP COLUMN IF EXISTS color;

-- Agregar la columna dinámica JSONB
ALTER TABLE public.product_variant 
ADD COLUMN attributes JSONB DEFAULT '{}'::jsonb;

-- Refrescar caché
NOTIFY pgrst, 'reload schema';