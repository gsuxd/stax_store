-- 1. Crear la tabla para la galería de imágenes
CREATE TABLE public.product_image (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES public.product(id) ON DELETE CASCADE, -- Si borras el producto, borras sus fotos
  image_url TEXT NOT NULL,
  display_order INT DEFAULT 0, -- Para ordenar la galería
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Habilitar RLS en la nueva tabla
ALTER TABLE public.product_image ENABLE ROW LEVEL SECURITY;

-- 3. Políticas RLS (Mismo patrón que productos)
CREATE POLICY "Imagenes publicas en galeria" 
ON public.product_image FOR SELECT 
USING (true); -- Cualquiera puede ver las fotos de la galería

CREATE POLICY "Solo admins modifican galeria" 
ON public.product_image FOR INSERT 
WITH CHECK (
    EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);
-- (Opcional: añadir DELETE y UPDATE para admins también)