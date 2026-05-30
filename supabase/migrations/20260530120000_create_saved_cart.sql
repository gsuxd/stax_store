-- ==============================================================================
-- MIGRATION: saved_cart — Carritos guardados para checkout vía WhatsApp
-- ==============================================================================

CREATE TABLE saved_cart (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_name VARCHAR(255),
    customer_phone VARCHAR(50),
    customer_email VARCHAR(255),
    cart_data JSONB NOT NULL,
    subtotal_usd DECIMAL(10, 2) NOT NULL,
    iva_usd DECIMAL(10, 2) NOT NULL DEFAULT 0,
    total_usd DECIMAL(10, 2) NOT NULL,
    notes TEXT,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'attended', 'completed', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    attended_at TIMESTAMP WITH TIME ZONE,
    attended_by UUID REFERENCES admin_profile(id) ON DELETE SET NULL
);

-- Índices
CREATE INDEX idx_saved_cart_status ON saved_cart(status);
CREATE INDEX idx_saved_cart_created_at ON saved_cart(created_at DESC);
CREATE INDEX idx_saved_cart_phone ON saved_cart(customer_phone);

-- ==============================================================================
-- RLS Policies
-- ==============================================================================
ALTER TABLE saved_cart ENABLE ROW LEVEL SECURITY;

-- Anónimo puede insertar (guardar carrito desde el storefront)
CREATE POLICY "Anyone can insert saved cart" ON saved_cart
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

-- Admins pueden ver y actualizar todo
CREATE POLICY "Admins can manage saved carts" ON saved_cart
    FOR ALL
    TO authenticated
    USING (EXISTS (SELECT 1 FROM admin_profile WHERE id = auth.uid()));

-- El propio usuario autenticado puede ver sus carritos guardados
CREATE POLICY "Users can view their own saved carts" ON saved_cart
    FOR SELECT
    TO authenticated
    USING (
        customer_email IS NOT NULL 
        AND customer_email = (SELECT email FROM auth.users WHERE id = auth.uid())
    );

-- ==============================================================================
-- Agregar whatsapp_number a global_settings
-- ==============================================================================
ALTER TABLE global_settings ADD COLUMN IF NOT EXISTS whatsapp_number VARCHAR(30);
