-- ==========================================
-- Mailchimp ecommerce cart tracking
-- ==========================================

ALTER TABLE abandoned_checkouts
  ADD COLUMN IF NOT EXISTS mailchimp_cart_id TEXT;

CREATE INDEX IF NOT EXISTS idx_abandoned_checkouts_mailchimp_cart
  ON abandoned_checkouts(mailchimp_cart_id)
  WHERE mailchimp_cart_id IS NOT NULL;

COMMENT ON COLUMN abandoned_checkouts.mailchimp_cart_id IS
  'Mailchimp ecommerce cart ID used for abandoned cart automations';

-- Upsert newsletter signup without requiring a purchase
CREATE OR REPLACE FUNCTION upsert_newsletter_contact(
  p_email TEXT,
  p_source TEXT DEFAULT 'newsletter'
)
RETURNS UUID AS $$
DECLARE
  contact_id UUID;
BEGIN
  INSERT INTO marketing_contacts (
    email,
    total_orders,
    total_spent,
    consent_marketing,
    source
  )
  VALUES (
    lower(trim(p_email)),
    0,
    0,
    true,
    COALESCE(p_source, 'newsletter')
  )
  ON CONFLICT (email) DO UPDATE SET
    consent_marketing = true,
    unsubscribed_at = NULL,
    source = CASE
      WHEN marketing_contacts.source = 'purchase' THEN marketing_contacts.source
      ELSE COALESCE(p_source, 'newsletter')
    END,
    updated_at = NOW()
  RETURNING id INTO contact_id;

  RETURN contact_id;
END;
$$ LANGUAGE plpgsql;
