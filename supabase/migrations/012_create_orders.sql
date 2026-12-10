-- ==========================================
-- ORDERS TABLE
-- Canonical order storage for checkout + fulfillment
-- ==========================================

CREATE TABLE IF NOT EXISTS orders (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  square_order_id TEXT UNIQUE,
  square_payment_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'initiated',
  customer_email TEXT,
  customer_name TEXT,
  customer_phone TEXT,
  delivery_details JSONB,
  cart_items JSONB NOT NULL DEFAULT '[]'::JSONB,
  subtotal_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  tax_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  shipping_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  source TEXT NOT NULL DEFAULT 'embedded_checkout',
  paid_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT orders_status_check CHECK (
    status IN ('initiated', 'payment_pending', 'paid', 'payment_failed', 'cancelled', 'refunded')
  )
);

CREATE INDEX idx_orders_square_order_id ON orders(square_order_id);
CREATE INDEX idx_orders_customer_email ON orders(customer_email);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);

CREATE OR REPLACE FUNCTION update_orders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_orders_updated_at();

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert on orders" ON orders
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update on orders" ON orders
  FOR UPDATE USING (true);

CREATE POLICY "Admins can read orders" ON orders
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.email = auth.jwt() ->> 'email'
    )
  );

COMMENT ON TABLE orders IS 'Canonical checkout and payment order records';
COMMENT ON COLUMN orders.square_order_id IS 'Square order identifier';
COMMENT ON COLUMN orders.square_payment_id IS 'Square payment identifier';
COMMENT ON COLUMN orders.delivery_details IS 'Delivery address and phone snapshot from checkout';
COMMENT ON COLUMN orders.cart_items IS 'Cart snapshot at checkout time';
