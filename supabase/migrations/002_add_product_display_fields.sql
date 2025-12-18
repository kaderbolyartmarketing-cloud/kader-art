-- Add new columns to products table for product show page
ALTER TABLE products 
  ADD COLUMN IF NOT EXISTS dimensions TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS medium TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS year TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_print BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- Add index for print products
CREATE INDEX IF NOT EXISTS idx_products_is_print ON products(is_print) WHERE is_print = true;

-- Add comment for metadata column
COMMENT ON COLUMN products.metadata IS 'Stores additional product metadata like print options as JSON';

