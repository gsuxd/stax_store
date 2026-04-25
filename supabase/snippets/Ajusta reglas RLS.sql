-- 1. Permitir a los administradores insertar nuevos productos
CREATE POLICY "Admins insertan productos" 
ON public.product FOR INSERT 
WITH CHECK (
    EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

-- 2. Permitir a los administradores actualizar productos existentes
CREATE POLICY "Admins actualizan productos" 
ON public.product FOR UPDATE 
USING (
    EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);

-- 3. Permitir a los administradores eliminar productos
CREATE POLICY "Admins eliminan productos" 
ON public.product FOR DELETE 
USING (
    EXISTS (SELECT 1 FROM public.admin_profile WHERE id = auth.uid())
);