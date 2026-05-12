-- 1. Crear el tipo de dato para los estados (si no existe)
DO $$ BEGIN
    CREATE TYPE sale_status AS ENUM ('pendiente', 'pagado', 'enviado', 'completado', 'cancelado');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Añadir la columna de estado a tu tabla 'sale' actual
ALTER TABLE public.sale 
ADD COLUMN IF NOT EXISTS status sale_status DEFAULT 'pendiente';

-- 3. Crear la tabla de detalles 'sale_item' para conectar con tu inventario dinámico
CREATE TABLE IF NOT EXISTS public.sale_item (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sale_id UUID REFERENCES public.sale(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.product(id),
    variant_id UUID REFERENCES public.product_variant(id),
    quantity INTEGER NOT NULL,
    unit_price_usd NUMERIC NOT NULL -- Alineado con tu nomenclatura '_usd'
);

-- 4. Habilitar seguridad
ALTER TABLE public.sale_item ENABLE ROW LEVEL SECURITY;

-- 5. Política para el admin
CREATE POLICY "Admins gestionan sale_item" ON public.sale_item FOR ALL USING (
    EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

-- 6. Refrescar tipos
NOTIFY pgrst, 'reload schema';