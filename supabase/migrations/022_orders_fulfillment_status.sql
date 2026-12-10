-- Fulfillment pipeline for admin Orders page (separate from payment `status`)
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS fulfillment_status TEXT;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_fulfillment_status_check;

ALTER TABLE orders ADD CONSTRAINT orders_fulfillment_status_check CHECK (
  fulfillment_status IS NULL
  OR fulfillment_status IN ('new_order', 'print_processing', 'shipped', 'delivered')
);

COMMENT ON COLUMN orders.fulfillment_status IS
  'Admin fulfillment: new_order, print_processing (print-only), shipped, delivered. NULL treated as new_order in UI.';

CREATE INDEX IF NOT EXISTS idx_orders_fulfillment_status ON orders (fulfillment_status)
  WHERE status = 'paid';

UPDATE orders
SET fulfillment_status = 'new_order'
WHERE fulfillment_status IS NULL
  AND status = 'paid';
