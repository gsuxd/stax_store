-- 1. Crear el bucket para productos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('products', 'products', true);

-- 2. Política: Permitir que CUALQUIERA vea las imágenes (Público)
CREATE POLICY "Imagenes públicas" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'products');

-- 3. Política: Solo administradores pueden subir/borrar imágenes
CREATE POLICY "Solo admins suben imagenes" 
ON storage.objects FOR INSERT 
WITH CHECK (
    bucket_id = 'products' AND 
    EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);