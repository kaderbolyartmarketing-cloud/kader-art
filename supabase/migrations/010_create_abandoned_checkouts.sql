-- ==========================================
-- ABANDONED CHECKOUTS TABLE
-- Stores abandoned cart data with email for recovery campaigns
-- ==========================================

CREATE TABLE IF NOT EXISTS abandoned_checkouts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  email TEXT NOT NULL,
  cart_items JSONB NOT NULL,
  cart_value DECIMAL(10, 2) NOT NULL,
  visitor_id UUID REFERENCES analytics_visitors(id) ON DELETE SET NULL,
  session_id UUID REFERENCES analytics_sessions(id) ON DELETE SET NULL,
  abandoned_at TIMESTAMP WITH TIME ZONE NOT NULL,
  recovered_at TIMESTAMP WITH TIME ZONE,
  recovery_order_id TEXT,
  emailed_at TIMESTAMP WITH TIME ZONE,
  email_count INTEGER DEFAULT 0,
  consent_marketing BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX idx_abandoned_checkouts_email ON abandoned_checkouts(email);
CREATE INDEX idx_abandoned_checkouts_abandoned_at ON abandoned_checkouts(abandoned_at DESC);
CREATE INDEX idx_abandoned_checkouts_recovered_at ON abandoned_checkouts(recovered_at) WHERE recovered_at IS NULL;
CREATE INDEX idx_abandoned_checkouts_emailed_at ON abandoned_checkouts(emailed_at) WHERE emailed_at IS NULL;
CREATE INDEX idx_abandoned_checkouts_consent ON abandoned_checkouts(consent_marketing) WHERE consent_marketing = true;

-- Composite index for active abandonments (not recovered, not emailed recently)
CREATE INDEX idx_abandoned_checkouts_active ON abandoned_checkouts(email, abandoned_at DESC) 
  WHERE recovered_at IS NULL;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_abandoned_checkouts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_abandoned_checkouts_updated_at
  BEFORE UPDATE ON abandoned_checkouts
  FOR EACH ROW
  EXECUTE FUNCTION update_abandoned_checkouts_updated_at();

-- Helper function to mark abandoned checkout as recovered
CREATE OR REPLACE FUNCTION mark_abandoned_checkout_recovered(
  p_email TEXT,
  p_order_id TEXT
)
RETURNS INTEGER AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  UPDATE abandoned_checkouts
  SET 
    recovered_at = NOW(),
    recovery_order_id = p_order_id,
    updated_at = NOW()
  WHERE 
    email = p_email
    AND recovered_at IS NULL;
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$ LANGUAGE plpgsql;

-- Helper function to get unrecovered abandoned checkouts
CREATE OR REPLACE FUNCTION get_unrecovered_abandoned_checkouts(
  p_days_old INTEGER DEFAULT 1,
  p_min_cart_value DECIMAL DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  email TEXT,
  cart_items JSONB,
  cart_value DECIMAL,
  abandoned_at TIMESTAMP WITH TIME ZONE,
  days_since_abandonment INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ac.id,
    ac.email,
    ac.cart_items,
    ac.cart_value,
    ac.abandoned_at,
    EXTRACT(DAY FROM NOW() - ac.abandoned_at)::INTEGER AS days_since_abandonment
  FROM abandoned_checkouts ac
  WHERE 
    ac.recovered_at IS NULL
    AND ac.abandoned_at <= NOW() - (p_days_old || ' days')::INTERVAL
    AND ac.cart_value >= p_min_cart_value
    AND ac.consent_marketing = true
  ORDER BY ac.abandoned_at DESC;
END;
$$ LANGUAGE plpgsql;

-- Row Level Security
ALTER TABLE abandoned_checkouts ENABLE ROW LEVEL SECURITY;

-- Policy: Allow public insert (for analytics tracking API)
CREATE POLICY "Allow public insert on abandoned_checkouts" ON abandoned_checkouts
  FOR INSERT WITH CHECK (true);

-- Policy: Admin-only read/write
CREATE POLICY "Admins can read abandoned_checkouts" ON abandoned_checkouts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM admin_users au 
      WHERE au.email = auth.jwt() ->> 'email'
    )
  );

CREATE POLICY "Admins can update abandoned_checkouts" ON abandoned_checkouts
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM admin_users au 
      WHERE au.email = auth.jwt() ->> 'email'
    )
  );

-- Comments
COMMENT ON TABLE abandoned_checkouts IS 'Stores abandoned checkout data with email for recovery campaigns';
COMMENT ON COLUMN abandoned_checkouts.email IS 'Customer email address (required for recovery campaigns)';
COMMENT ON COLUMN abandoned_checkouts.cart_items IS 'Full cart snapshot as JSONB';
COMMENT ON COLUMN abandoned_checkouts.recovered_at IS 'Timestamp when customer completed purchase (marks as recovered)';
COMMENT ON COLUMN abandoned_checkouts.recovery_order_id IS 'Square order ID if checkout was recovered';
COMMENT ON COLUMN abandoned_checkouts.emailed_at IS 'Timestamp when recovery email was last sent';
COMMENT ON COLUMN abandoned_checkouts.email_count IS 'Number of recovery emails sent to this abandoned checkout';
COMMENT ON COLUMN abandoned_checkouts.consent_marketing IS 'GDPR marketing consent flag';
