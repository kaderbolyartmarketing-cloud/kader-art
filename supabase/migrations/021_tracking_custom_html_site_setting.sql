-- Optional extra snippets (pixels, tags) edited in Admin → Settings → Tracking & Analytics
INSERT INTO site_settings (setting_key, setting_value, setting_type, description)
VALUES (
  'tracking_custom_html',
  '',
  'string',
  'Raw HTML/snippets appended with GTM and Facebook Pixel on public pages (not /admin). Trusted super-admin content only.'
)
ON CONFLICT (setting_key) DO NOTHING;
