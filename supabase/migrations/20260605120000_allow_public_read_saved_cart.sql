-- ==============================================================================
-- MIGRATION: Permitir lectura pública de saved_cart por ID
-- Así cualquiera con el link puede ver el carrito compartido.
-- ==============================================================================

-- Política: cualquiera (anon o authenticated) puede leer un saved_cart por su ID
CREATE POLICY "Anyone can read saved cart by id" ON saved_cart
    FOR SELECT
    TO anon, authenticated
    USING (true);
