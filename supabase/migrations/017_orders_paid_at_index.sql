-- Speed admin analytics queries that filter paid orders by completion time
CREATE INDEX IF NOT EXISTS idx_orders_paid_at_paid
  ON orders (paid_at DESC)
  WHERE status = 'paid' AND paid_at IS NOT NULL;
