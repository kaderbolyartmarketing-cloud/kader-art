-- Create site_settings table for global site configuration
CREATE TABLE IF NOT EXISTS site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT UNIQUE NOT NULL,
  setting_value TEXT,
  setting_type TEXT DEFAULT 'string', -- 'string', 'number', 'boolean', 'json'
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by TEXT -- Email of admin who last updated
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_site_settings_key ON site_settings(setting_key);

-- Insert default tracking pixel settings
INSERT INTO site_settings (setting_key, setting_value, setting_type, description) VALUES
  ('gtm_container_id', '', 'string', 'Google Tag Manager Container ID (e.g., GTM-XXXXXXX)'),
  ('facebook_pixel_id', '', 'string', 'Facebook Pixel ID (e.g., 1234567890123456)')
ON CONFLICT (setting_key) DO NOTHING;

-- Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_site_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER site_settings_updated_at
  BEFORE UPDATE ON site_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_site_settings_updated_at();

-- Enable RLS
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

-- Create helper function (reuse existing from migration 006)
CREATE OR REPLACE FUNCTION is_user_admin(user_email TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users WHERE email = user_email
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS Policies
-- Admins can read all settings
CREATE POLICY "Admins can read site settings"
  ON site_settings
  FOR SELECT
  USING (is_user_admin((SELECT auth.jwt()->>'email')));

-- Admins can update settings
CREATE POLICY "Admins can update site settings"
  ON site_settings
  FOR UPDATE
  USING (is_user_admin((SELECT auth.jwt()->>'email')));

-- Admins can insert settings
CREATE POLICY "Admins can insert site settings"
  ON site_settings
  FOR INSERT
  WITH CHECK (is_user_admin((SELECT auth.jwt()->>'email')));

COMMENT ON TABLE site_settings IS 'Global site configuration settings including tracking pixels, API keys, and feature flags';

