-- ==========================================
-- POLÍTICAS PARA ADMIN_PROFILE
-- ==========================================

-- Permitir que un usuario autenticado lea su propio rol (Vital para que funcionen las otras reglas)
CREATE POLICY "Admins can view their own profile" 
ON admin_profile 
FOR SELECT 
TO authenticated 
USING (id = (SELECT auth.uid()));