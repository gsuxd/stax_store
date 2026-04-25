-- Agregar controles de visibilidad a las categorías
ALTER TABLE public.category 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,     -- ¿Aparece en la tienda general?
ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;  -- ¿Aparece destacada en el Home?

-- Refrescar la caché de la API
NOTIFY pgrst, 'reload schema';