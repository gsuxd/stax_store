-- Drop the Full Text Search (FTS) infrastructure
-- We're using .ilike() for substring search instead

-- Drop the GIN index on search_vector
DROP INDEX IF EXISTS idx_product_search;

-- Drop the search_vector column from product table
ALTER TABLE product DROP COLUMN IF EXISTS search_vector;
