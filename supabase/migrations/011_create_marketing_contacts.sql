-- ==========================================
-- MARKETING CONTACTS TABLE
-- Stores customer emails from purchases for marketing campaigns
-- ==========================================

CREATE TABLE IF NOT EXISTS marketing_contacts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  first_order_id TEXT,
  first_order_date TIMESTAMP WITH TIME ZONE,
  first_order_value DECIMAL(10, 2),
  total_orders INTEGER DEFAULT 1,
  total_spent DECIMAL(10, 2) DEFAULT 0,
  last_order_date TIMESTAMP WITH TIME ZONE,
  visitor_id UUID REFERENCES analytics_visitors(id) ON DELETE SET NULL,
  consent_marketing BOOLEAN DEFAULT true,
  unsubscribed_at TIMESTAMP WITH TIME ZONE,
  source TEXT DEFAULT 'purchase',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX idx_marketing_contacts_email ON marketing_contacts(email);
CREATE INDEX idx_marketing_contacts_consent ON marketing_contacts(consent_marketing) WHERE consent_marketing = true;
CREATE INDEX idx_marketing_contacts_unsubscribed ON marketing_contacts(unsubscribed_at) WHERE unsubscribed_at IS NULL;
CREATE INDEX idx_marketing_contacts_last_order ON marketing_contacts(last_order_date DESC);
CREATE INDEX idx_marketing_contacts_source ON marketing_contacts(source);

-- Composite index for active marketing contacts (consented, not unsubscribed)
CREATE INDEX idx_marketing_contacts_active ON marketing_contacts(email, last_order_date DESC)
  WHERE consent_marketing = true AND unsubscribed_at IS NULL;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_marketing_contacts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_marketing_contacts_updated_at
  BEFORE UPDATE ON marketing_contacts
  FOR EACH ROW
  EXECUTE FUNCTION update_marketing_contacts_updated_at();

-- Function to upsert marketing contact from purchase
CREATE OR REPLACE FUNCTION upsert_marketing_contact(
  p_email TEXT,
  p_order_id TEXT,
  p_order_value DECIMAL,
  p_order_date TIMESTAMP WITH TIME ZONE,
  p_visitor_id UUID DEFAULT NULL,
  p_source TEXT DEFAULT 'purchase'
)
RETURNS UUID AS $$
DECLARE
  contact_id UUID;
BEGIN
  INSERT INTO marketing_contacts (
    email,
    first_order_id,
    first_order_date,
    first_order_value,
    total_orders,
    total_spent,
    last_order_date,
    visitor_id,
    consent_marketing,
    source
  )
  VALUES (
    p_email,
    p_order_id,
    p_order_date,
    p_order_value,
    1,
    p_order_value,
    p_order_date,
    p_visitor_id,
    true,
    p_source
  )
  ON CONFLICT (email) DO UPDATE SET
    total_orders = marketing_contacts.total_orders + 1,
    total_spent = marketing_contacts.total_spent + p_order_value,
    last_order_date = GREATEST(marketing_contacts.last_order_date, p_order_date),
    visitor_id = COALESCE(p_visitor_id, marketing_contacts.visitor_id),
    updated_at = NOW()
  RETURNING id INTO contact_id;
  
  RETURN contact_id;
END;
$$ LANGUAGE plpgsql;

-- Row Level Security
ALTER TABLE marketing_contacts ENABLE ROW LEVEL SECURITY;

-- Policy: Allow public insert (for webhook API)
CREATE POLICY "Allow public insert on marketing_contacts" ON marketing_contacts
  FOR INSERT WITH CHECK (true);

-- Policy: Allow public update (for upsert operations)
CREATE POLICY "Allow public update on marketing_contacts" ON marketing_contacts
  FOR UPDATE USING (true);

-- Policy: Admin-only read
CREATE POLICY "Admins can read marketing_contacts" ON marketing_contacts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM admin_users au 
      WHERE au.email = auth.jwt() ->> 'email'
    )
  );

-- Comments
COMMENT ON TABLE marketing_contacts IS 'Stores customer emails from purchases for marketing campaigns';
COMMENT ON COLUMN marketing_contacts.email IS 'Customer email address (unique)';
COMMENT ON COLUMN marketing_contacts.first_order_id IS 'Square order ID of first purchase';
COMMENT ON COLUMN marketing_contacts.first_order_date IS 'Date of first purchase';
COMMENT ON COLUMN marketing_contacts.total_orders IS 'Total number of orders placed';
COMMENT ON COLUMN marketing_contacts.total_spent IS 'Total amount spent across all orders';
COMMENT ON COLUMN marketing_contacts.consent_marketing IS 'GDPR marketing consent (defaults to true for purchases)';
COMMENT ON COLUMN marketing_contacts.unsubscribed_at IS 'Timestamp when customer unsubscribed from marketing';
COMMENT ON COLUMN marketing_contacts.source IS 'Source of contact: purchase, abandoned_checkout_recovery, etc.';
