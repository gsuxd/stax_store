-- 1. Agregar campos de branding a la tabla brand
ALTER TABLE public.brand 
ADD COLUMN IF NOT EXISTS logo_url TEXT,
ADD COLUMN IF NOT EXISTS primary_color TEXT DEFAULT '#0047AB';

-- 2. Crear bucket para logos de marcas si prefieres separarlos de los productos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('brands', 'brands', true)
ON CONFLICT (id) DO NOTHING;

-- 3. Políticas de Storage para el nuevo bucket (público para lectura, admin para subida)
CREATE POLICY "Logos publicos" ON storage.objects FOR SELECT USING (bucket_id = 'brands');
CREATE POLICY "Admins suben logos" ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'brands' AND EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);