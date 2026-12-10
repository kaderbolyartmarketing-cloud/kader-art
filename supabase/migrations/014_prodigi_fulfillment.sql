-- ==========================================
-- PRODIGI FULFILLMENT
-- Maps local variants to Prodigi SKUs and tracks Prodigi order sync state
-- ==========================================

-- Variant -> Prodigi mapping (one active mapping per variant)
CREATE TABLE IF NOT EXISTS variant_fulfillment_mappings (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  variant_id UUID NOT NULL REFERENCES variants(id) ON DELETE CASCADE,
  prodigi_sku TEXT NOT NULL,
  shipping_method TEXT NOT NULL DEFAULT 'Standard'
    CHECK (shipping_method IN ('Budget', 'Standard', 'StandardPlus', 'Express', 'Overnight')),
  sizing TEXT NOT NULL DEFAULT 'fillPrintArea'
    CHECK (sizing IN ('fillPrintArea', 'fitPrintArea', 'stretchToPrintArea')),
  attributes JSONB NOT NULL DEFAULT '{}'::JSONB,
  asset_print_area TEXT NOT NULL DEFAULT 'default',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT variant_fulfillment_mappings_variant_id_key UNIQUE (variant_id)
);

CREATE INDEX IF NOT EXISTS idx_variant_fulfillment_mappings_active
  ON variant_fulfillment_mappings(variant_id)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_variant_fulfillment_mappings_sku ON variant_fulfillment_mappings(prodigi_sku);

COMMENT ON TABLE variant_fulfillment_mappings IS 'Maps store variants to Prodigi product SKUs and print settings';

-- Prodigi submission state (keyed to Square order)
CREATE TABLE IF NOT EXISTS prodigi_orders (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  square_order_id TEXT NOT NULL REFERENCES orders(square_order_id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL,
  prodigi_order_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'submitted', 'failed', 'skipped')),
  outcome TEXT,
  stage TEXT,
  last_error TEXT,
  request_payload JSONB,
  response_payload JSONB,
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT prodigi_orders_square_order_id_key UNIQUE (square_order_id),
  CONSTRAINT prodigi_orders_idempotency_key_key UNIQUE (idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_prodigi_orders_status ON prodigi_orders(status);
CREATE INDEX IF NOT EXISTS idx_prodigi_orders_prodigi_order_id ON prodigi_orders(prodigi_order_id)
  WHERE prodigi_order_id IS NOT NULL;

COMMENT ON TABLE prodigi_orders IS 'Tracks Prodigi Print API submissions for paid Square orders';

CREATE OR REPLACE FUNCTION update_variant_fulfillment_mappings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_variant_fulfillment_mappings_updated_at ON variant_fulfillment_mappings;
CREATE TRIGGER update_variant_fulfillment_mappings_updated_at
  BEFORE UPDATE ON variant_fulfillment_mappings
  FOR EACH ROW
  EXECUTE FUNCTION update_variant_fulfillment_mappings_updated_at();

CREATE OR REPLACE FUNCTION update_prodigi_orders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_prodigi_orders_updated_at ON prodigi_orders;
CREATE TRIGGER update_prodigi_orders_updated_at
  BEFORE UPDATE ON prodigi_orders
  FOR EACH ROW
  EXECUTE FUNCTION update_prodigi_orders_updated_at();

ALTER TABLE variant_fulfillment_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE prodigi_orders ENABLE ROW LEVEL SECURITY;

-- Admins manage catalog mappings (service role bypasses RLS for automation)
CREATE POLICY "Admins can read variant_fulfillment_mappings"
  ON variant_fulfillment_mappings FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users au WHERE au.email = (auth.jwt() ->> 'email'))
  );

CREATE POLICY "Admins can insert variant_fulfillment_mappings"
  ON variant_fulfillment_mappings FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_users au WHERE au.email = (auth.jwt() ->> 'email'))
  );

CREATE POLICY "Admins can update variant_fulfillment_mappings"
  ON variant_fulfillment_mappings FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users au WHERE au.email = (auth.jwt() ->> 'email'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_users au WHERE au.email = (auth.jwt() ->> 'email'))
  );

CREATE POLICY "Admins can delete variant_fulfillment_mappings"
  ON variant_fulfillment_mappings FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users au WHERE au.email = (auth.jwt() ->> 'email'))
  );

CREATE POLICY "Admins can read prodigi_orders"
  ON prodigi_orders FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users au WHERE au.email = (auth.jwt() ->> 'email'))
  );
