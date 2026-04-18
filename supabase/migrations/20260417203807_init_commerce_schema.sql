-- ==============================================================================
-- 1. Extensions and Setup
-- ==============================================================================
-- Habilitamos la extensión para UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 2. Base Table Creation (Without Foreign Keys Yet)
-- ==============================================================================

CREATE TABLE global_settings (
    id INT PRIMARY KEY DEFAULT 1,
    current_bcv_rate DECIMAL(10, 2) NOT NULL,
    last_updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_manual_override BOOLEAN DEFAULT false
);

CREATE TABLE admin_profile (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL CHECK (role IN ('superadmin', 'admin'))
);

CREATE TABLE customer_profile (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    dni VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(50),
    shipping_address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE category (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    is_active BOOLEAN DEFAULT true
);

CREATE TABLE brand (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL
);

-- ==============================================================================
-- 3. Commerce Schema: Products, Promotions, Inventory, Sales
-- ==============================================================================

CREATE TABLE product (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price_usd DECIMAL(10, 2) NOT NULL,
    category_id UUID REFERENCES category(id) ON DELETE SET NULL,
    brand_id UUID REFERENCES brand(id) ON DELETE SET NULL,
    is_published BOOLEAN DEFAULT true,
    -- FTS: Vector de búsqueda autogenerado
    search_vector tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('spanish', coalesce(name, '')), 'A') || 
        setweight(to_tsvector('spanish', coalesce(description, '')), 'B')
    ) STORED
);

CREATE TABLE promotion (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    discount_type VARCHAR(50) CHECK (discount_type IN ('PERCENTAGE', 'FIXED_AMOUNT')),
    discount_value DECIMAL(10, 2) NOT NULL,
    target_type VARCHAR(50) CHECK (target_type IN ('PRODUCT', 'CATEGORY', 'BRAND', 'CART_TOTAL')),
    target_id UUID, -- Puede ser null para CART_TOTAL
    min_price_threshold DECIMAL(10, 2),
    start_date TIMESTAMP WITH TIME ZONE,
    end_date TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT true
);

CREATE TABLE inventory (
    product_id UUID PRIMARY KEY REFERENCES product(id) ON DELETE CASCADE,
    current_stock INT DEFAULT 0,
    min_threshold INT DEFAULT 5,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE sale (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_profile_id UUID REFERENCES customer_profile(id) ON DELETE SET NULL,
    admin_id UUID REFERENCES admin_profile(id) ON DELETE SET NULL,
    promotion_id UUID REFERENCES promotion(id) ON DELETE SET NULL,
    subtotal_usd DECIMAL(10, 2) NOT NULL,
    promotion_discount_usd DECIMAL(10, 2) DEFAULT 0,
    custom_discount_usd DECIMAL(10, 2) DEFAULT 0,
    final_total_usd DECIMAL(10, 2) NOT NULL,
    currency_paid VARCHAR(10) CHECK (currency_paid IN ('USD', 'VES')),
    exchange_rate_snapshot DECIMAL(10, 2),
    payment_reference VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE inventory_movement (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID REFERENCES product(id) ON DELETE CASCADE,
    sale_id UUID REFERENCES sale(id) ON DELETE CASCADE,
    admin_id UUID REFERENCES admin_profile(id) ON DELETE SET NULL,
    movement_type VARCHAR(50) CHECK (movement_type IN ('IN', 'OUT', 'ADJUST')),
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_cost_usd DECIMAL(10, 2), -- Solo para IN
    unit_price_usd_snapshot DECIMAL(10, 2), -- Solo para OUT
    reference_note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==============================================================================
-- 4. Indexes for Performance
-- ==============================================================================

-- B-Tree Indexes for foreign keys and common queries
CREATE INDEX idx_product_category ON product(category_id);
CREATE INDEX idx_product_brand ON product(brand_id);
CREATE INDEX idx_inventory_movement_product ON inventory_movement(product_id);
CREATE INDEX idx_inventory_movement_sale ON inventory_movement(sale_id);
CREATE INDEX idx_sale_created_at ON sale(created_at);

-- GIN Index for Full Text Search (Search engine performance)
CREATE INDEX idx_product_search ON product USING GIN (search_vector);

-- Partial Indexes (For Ultrafast Queries on catalog)
CREATE INDEX idx_category_active ON category(id) WHERE is_active = true;
CREATE INDEX idx_product_published ON product(id) WHERE is_published = true;
CREATE INDEX idx_promotion_active ON promotion(id) WHERE is_active = true;

-- Composed index for promotion targeting
CREATE INDEX idx_promotion_target ON promotion(target_type, target_id);

-- ==============================================================================
-- 5. Business Logic: TRIGGERS (Inventory Management)
-- ==============================================================================

-- Function that updates the inventory stock according to the movement type
CREATE OR REPLACE FUNCTION update_inventory_stock()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.movement_type = 'IN' THEN
        UPDATE inventory 
        SET current_stock = current_stock + NEW.quantity, last_updated = NOW()
        WHERE product_id = NEW.product_id;
    ELSIF NEW.movement_type = 'OUT' THEN
        UPDATE inventory 
        SET current_stock = current_stock - NEW.quantity, last_updated = NOW()
        WHERE product_id = NEW.product_id;
    ELSIF NEW.movement_type = 'ADJUST' THEN
        -- Asumimos que ADJUST sobreescribe el stock exacto en este caso base
        UPDATE inventory 
        SET current_stock = NEW.quantity, last_updated = NOW()
        WHERE product_id = NEW.product_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for inventory_movement
CREATE TRIGGER trigger_update_inventory
AFTER INSERT ON inventory_movement
FOR EACH ROW EXECUTE FUNCTION update_inventory_stock();

-- ==============================================================================
-- 6. Security: ROW LEVEL SECURITY (RLS)
-- ==============================================================================

-- Enabling RLS on all tables
ALTER TABLE global_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE category ENABLE ROW LEVEL SECURITY;
ALTER TABLE brand ENABLE ROW LEVEL SECURITY;
ALTER TABLE product ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotion ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movement ENABLE ROW LEVEL SECURITY;

-- --- Public Lecture Politics (Catalog) ---
CREATE POLICY "Public can view active categories" ON category FOR SELECT USING (is_active = true);
CREATE POLICY "Public can view active brands" ON brand FOR SELECT USING (true);
CREATE POLICY "Public can view published products" ON product FOR SELECT USING (is_published = true);
CREATE POLICY "Public can view active promotions" ON promotion FOR SELECT USING (is_active = true);
CREATE POLICY "Public can view global settings (Tasa BCV)" ON global_settings FOR SELECT USING (true);

-- --- Clients Policies (User Management) ---
CREATE POLICY "Customers can view their own profile" ON customer_profile FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Customers can update their own profile" ON customer_profile FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can view everything in category" ON category FOR ALL USING (EXISTS (SELECT 1 FROM admin_profile WHERE id = auth.uid()));
CREATE POLICY "Admins can view everything in product" ON product FOR ALL USING (EXISTS (SELECT 1 FROM admin_profile WHERE id = auth.uid()));
CREATE POLICY "Admins can manage inventory" ON inventory FOR ALL USING (EXISTS (SELECT 1 FROM admin_profile WHERE id = auth.uid()));
CREATE POLICY "Admins can view and insert movements" ON inventory_movement FOR ALL USING (EXISTS (SELECT 1 FROM admin_profile WHERE id = auth.uid()));
CREATE POLICY "Admins can manage sales" ON sale FOR ALL USING (EXISTS (SELECT 1 FROM admin_profile WHERE id = auth.uid()));