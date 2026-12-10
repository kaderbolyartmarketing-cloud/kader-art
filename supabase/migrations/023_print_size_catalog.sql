-- Global print size catalog for admin product forms (labels used in products.metadata.printOptions)
INSERT INTO site_settings (setting_key, setting_value, setting_type, description)
VALUES (
  'print_size_catalog',
  '[
    {"id":"xs","label":"XS (24\" x 36\")","sortOrder":0},
    {"id":"small","label":"Small (36\" x 48\")","sortOrder":1},
    {"id":"medium","label":"Medium (48\" x 60\")","sortOrder":2},
    {"id":"large","label":"Large (40\" x 60\")","sortOrder":3},
    {"id":"xl","label":"XL (43\" x 79\")","sortOrder":4}
  ]',
  'json',
  'Global print size labels for admin product forms; products reference sizes by label string in metadata.printOptions'
)
ON CONFLICT (setting_key) DO NOTHING;
