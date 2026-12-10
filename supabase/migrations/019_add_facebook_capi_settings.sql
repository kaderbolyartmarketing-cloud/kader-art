-- Facebook Conversions API settings (server-side only; do not expose to browser bundles)

INSERT INTO site_settings (setting_key, setting_value, setting_type, description)
VALUES
  (
    'facebook_capi_access_token',
    '',
    'string',
    'Facebook Conversions API access token for server-side event delivery.'
  ),
  (
    'facebook_capi_test_event_code',
    '',
    'string',
    'Optional Facebook Conversions API test event code for Events Manager Test Events.'
  )
ON CONFLICT (setting_key) DO UPDATE
SET
  setting_type = EXCLUDED.setting_type,
  description = EXCLUDED.description;
