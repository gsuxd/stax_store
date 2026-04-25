-- Añadir columna de imagen si no existe
ALTER TABLE public.product 
ADD COLUMN IF NOT EXISTS image_url TEXT;

-- (Opcional) Si quieres que todos los productos tengan imagen obligatoriamente:
-- ALTER TABLE public.product ALTER COLUMN image_url SET NOT NULL;