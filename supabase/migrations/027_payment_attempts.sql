-- ==========================================
-- PAYMENT ATTEMPTS
-- One row per failed payment attempt, with the Square reason, so support can see why a
-- shopper's payment did not go through. Written by trusted server code (service key) only.
-- ==========================================

CREATE TABLE IF NOT EXISTS payment_attempts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  -- No FK to orders: a failure can happen before the local order row exists.
  square_order_id TEXT,
  square_payment_id TEXT,
  outcome TEXT NOT NULL,
  source TEXT NOT NULL,
  http_status INTEGER,
  error_code TEXT NOT NULL,
  error_category TEXT NOT NULL,
  error_detail TEXT,
  raw_errors JSONB,
  amount DECIMAL(10, 2),
  currency TEXT NOT NULL DEFAULT 'USD',
  customer_email TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT payment_attempts_outcome_check CHECK (
    outcome IN ('declined', 'failed', 'canceled', 'error')
  ),
  CONSTRAINT payment_attempts_source_check CHECK (source IN ('checkout', 'webhook'))
);

CREATE INDEX IF NOT EXISTS idx_payment_attempts_created_at ON payment_attempts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_attempts_square_order_id ON payment_attempts(square_order_id);
CREATE INDEX IF NOT EXISTS idx_payment_attempts_customer_email ON payment_attempts(customer_email);

-- Square re-delivers webhooks; one row per payment + outcome keeps retries from duplicating.
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_attempts_webhook_unique
  ON payment_attempts(square_payment_id, outcome)
  WHERE source = 'webhook' AND square_payment_id IS NOT NULL;

ALTER TABLE payment_attempts ENABLE ROW LEVEL SECURITY;

-- Admins can read. There are deliberately no insert/update policies: the service key bypasses
-- RLS, and the public key must never be able to write or read payment failure data.
DROP POLICY IF EXISTS "Admins can read payment attempts" ON payment_attempts;
CREATE POLICY "Admins can read payment attempts" ON payment_attempts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.email = auth.jwt() ->> 'email'
    )
  );

COMMENT ON TABLE payment_attempts IS 'Failed payment attempts with the Square error reason';
COMMENT ON COLUMN payment_attempts.outcome IS 'declined (payment method refused), failed/canceled (Square payment status), error (anything else, incl. our own errors)';
COMMENT ON COLUMN payment_attempts.source IS 'checkout = observed by the checkout API; webhook = Square payment.updated event';
COMMENT ON COLUMN payment_attempts.error_code IS 'Square error code, e.g. CVV_FAILURE, INSUFFICIENT_FUNDS; INTERNAL_ERROR for our own failures';
