-- One purchase analytics row per Square order.
--
-- The Square webhook inserts this row first and treats a unique violation (23505) as "this order
-- was already processed". Square delivers payment.created and payment.updated, and retries any
-- delivery it thinks failed, so without this the one-time steps (marketing contact totals,
-- Mailchimp order, sales emails) would repeat for the same sale.

CREATE UNIQUE INDEX IF NOT EXISTS idx_analytics_events_purchase_order_unique
  ON analytics_events (order_id)
  WHERE event_type = 'purchase' AND order_id IS NOT NULL;
