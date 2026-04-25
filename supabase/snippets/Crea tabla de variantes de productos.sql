-- Crear la tabla de variantes
CREATE TABLE public.product_variant (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id UUID REFERENCES public.product(id) ON DELETE CASCADE,
    name TEXT, -- Ej: "Talla M - Color Negro"
    size TEXT, -- Ej: "S", "M", "L", "XL"
    color TEXT, -- Ej: "Negro", "Blanco", "Rojo"
    sku TEXT UNIQUE, -- El SKU real pertenece a la variante
    stock INTEGER DEFAULT 0 NOT NULL,
    price_adjustment DECIMAL(10,2) DEFAULT 0, -- Por si la XXL cuesta $5 más
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.product_variant ENABLE ROW LEVEL SECURITY;

-- Políticas de lectura (Público)
CREATE POLICY "Lectura publica de variantes" 
ON public.product_variant FOR SELECT USING (true);

-- Políticas de escritura (Admins)
CREATE POLICY "Admins gestionan variantes" 
ON public.product_variant FOR ALL USING (
    EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

-- Refrescar la caché
NOTIFY pgrst, 'reload schema';