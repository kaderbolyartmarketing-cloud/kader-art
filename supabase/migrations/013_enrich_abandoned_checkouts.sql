-- ==========================================
-- ENRICH ABANDONED CHECKOUTS
-- Add customer profile + delivery snapshot
-- ==========================================

ALTER TABLE abandoned_checkouts
  ADD COLUMN IF NOT EXISTS customer_name TEXT,
  ADD COLUMN IF NOT EXISTS delivery_details JSONB;

COMMENT ON COLUMN abandoned_checkouts.customer_name IS 'Customer name captured during checkout';
COMMENT ON COLUMN abandoned_checkouts.delivery_details IS 'Delivery snapshot captured during checkout';
