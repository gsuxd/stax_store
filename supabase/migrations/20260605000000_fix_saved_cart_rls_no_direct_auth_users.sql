-- Fix: Replace direct auth.users access in saved_cart RLS policy with auth.email()
-- auth.email() reads from JWT claims, avoiding "permission denied for table users".

BEGIN;

-- Drop the old policy that queries auth.users directly
DROP POLICY IF EXISTS "Users can view their own saved carts" ON saved_cart;

-- Recreate using auth.email() from JWT claims
CREATE POLICY "Users can view their own saved carts" ON saved_cart
    FOR SELECT
    TO authenticated
    USING (
        customer_email IS NOT NULL 
        AND customer_email = auth.email()
    );

COMMIT;
