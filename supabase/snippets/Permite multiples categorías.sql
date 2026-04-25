-- 1. Crear tabla intermedia para la relación Muchos a Muchos
CREATE TABLE public.product_category (
    product_id UUID REFERENCES public.product(id) ON DELETE CASCADE,
    category_id UUID REFERENCES public.category(id) ON DELETE CASCADE,
    PRIMARY KEY (product_id, category_id)
);

-- 2. Migrar los datos existentes (para no perder la categoría de los productos que ya creaste)
INSERT INTO public.product_category (product_id, category_id)
SELECT id, category_id FROM public.product WHERE category_id IS NOT NULL;

-- 3. Borrar la columna vieja de la tabla product
ALTER TABLE public.product DROP COLUMN category_id;

-- 4. Seguridad RLS para la nueva tabla
ALTER TABLE public.product_category ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lectura publica categorias" ON public.product_category FOR SELECT USING (true);
CREATE POLICY "Admins gestionan categorias" ON public.product_category FOR ALL USING (
    EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

-- 5. Refrescar caché de la API
NOTIFY pgrst, 'reload schema';