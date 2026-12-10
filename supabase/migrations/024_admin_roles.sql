-- Dynamic admin roles with page-level access; link admin_users to Supabase Auth.

CREATE TABLE IF NOT EXISTS admin_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  page_keys TEXT[] NOT NULL DEFAULT '{}',
  is_system BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_roles_slug ON admin_roles(slug);

ALTER TABLE admin_users
  ADD COLUMN IF NOT EXISTS role_id UUID REFERENCES admin_roles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE;

CREATE INDEX IF NOT EXISTS idx_admin_users_role_id ON admin_users(role_id);
CREATE INDEX IF NOT EXISTS idx_admin_users_auth_user_id ON admin_users(auth_user_id);

-- Seed default roles
INSERT INTO admin_roles (slug, name, description, page_keys, is_system)
VALUES
  (
    'super_admin',
    'Super Admin',
    'Full access including admin user and role management',
    ARRAY['*'],
    true
  ),
  (
    'full_admin',
    'Admin',
    'Full dashboard access',
    ARRAY['dashboard', 'products', 'orders', 'import', 'content', 'categories', 'email', 'analytics', 'settings', 'help'],
    true
  ),
  (
    'product_management',
    'Product Management',
    'Manage products, categories, and content',
    ARRAY['dashboard', 'products', 'categories', 'content', 'help'],
    true
  )
ON CONFLICT (slug) DO NOTHING;

-- Map existing admin_users to roles
UPDATE admin_users au
SET role_id = r.id
FROM admin_roles r
WHERE au.role_id IS NULL
  AND au.role = 'super_admin'
  AND r.slug = 'super_admin';

UPDATE admin_users au
SET role_id = r.id
FROM admin_roles r
WHERE au.role_id IS NULL
  AND (au.role IS NULL OR au.role = 'admin')
  AND r.slug = 'full_admin';

ALTER TABLE admin_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read admin roles" ON admin_roles;
CREATE POLICY "Admins can read admin roles"
  ON admin_roles
  FOR SELECT
  TO authenticated
  USING (is_user_admin(auth.jwt()->>'email'));

DROP POLICY IF EXISTS "Super admins manage admin roles" ON admin_roles;
CREATE POLICY "Super admins manage admin roles"
  ON admin_roles
  FOR ALL
  TO authenticated
  USING (is_user_super_admin(auth.jwt()->>'email'))
  WITH CHECK (is_user_super_admin(auth.jwt()->>'email'));

-- Allow admins to update their own notification prefs
DROP POLICY IF EXISTS "Super admins can update admin users" ON admin_users;
DROP POLICY IF EXISTS "Admins can update own notification prefs" ON admin_users;

CREATE POLICY "Super admins can update admin users"
  ON admin_users
  FOR UPDATE
  TO authenticated
  USING (is_user_super_admin(auth.jwt()->>'email'))
  WITH CHECK (is_user_super_admin(auth.jwt()->>'email'));

CREATE POLICY "Admins can update own notification prefs"
  ON admin_users
  FOR UPDATE
  TO authenticated
  USING (email = auth.jwt()->>'email')
  WITH CHECK (email = auth.jwt()->>'email');

COMMENT ON COLUMN admin_users.auth_user_id IS 'Linked Supabase Auth user id (auth.users.id)';
COMMENT ON COLUMN admin_users.role_id IS 'Permission role; supersedes legacy role column for page access';
COMMENT ON TABLE admin_roles IS 'Admin permission roles with page_keys array (* = all pages)';
