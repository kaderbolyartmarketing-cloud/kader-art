-- Add new columns to existing admin_users table
ALTER TABLE admin_users 
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ;

-- Create index for role
CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users(role);

-- Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_admin_users_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS admin_users_updated_at ON admin_users;
CREATE TRIGGER admin_users_updated_at
  BEFORE UPDATE ON admin_users
  FOR EACH ROW
  EXECUTE FUNCTION update_admin_users_updated_at();

-- Update existing users to have super_admin role (make your first admin a super admin)
-- Replace 'your-admin-email@example.com' with your actual admin email
UPDATE admin_users 
SET role = 'super_admin' 
WHERE email = 'admin@kaderbolyart.com';

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Admin users can manage admin_users" ON admin_users;
DROP POLICY IF EXISTS "Authenticated users can read admin_users" ON admin_users;
DROP POLICY IF EXISTS "Super admins can insert admin_users" ON admin_users;
DROP POLICY IF EXISTS "Super admins can delete admin_users" ON admin_users;
DROP POLICY IF EXISTS "Super admins can update admin_users" ON admin_users;

-- Create updated policies for better security

-- Only authenticated users can read admin_users
CREATE POLICY "Authenticated users can read admin_users"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.email = auth.jwt()->>'email'
    )
  );

-- Only super_admins can insert new admin users
CREATE POLICY "Super admins can insert admin_users"
  ON admin_users
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.email = auth.jwt()->>'email'
      AND au.role = 'super_admin'
    )
  );

-- Only super_admins can delete admin users (except themselves)
CREATE POLICY "Super admins can delete admin_users"
  ON admin_users
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.email = auth.jwt()->>'email'
      AND au.role = 'super_admin'
    )
    AND email != auth.jwt()->>'email'
  );

-- Only super_admins can update admin users
CREATE POLICY "Super admins can update admin_users"
  ON admin_users
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.email = auth.jwt()->>'email'
      AND au.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.email = auth.jwt()->>'email'
      AND au.role = 'super_admin'
    )
  );

-- Create function to update last_login timestamp
CREATE OR REPLACE FUNCTION update_admin_last_login(user_email TEXT)
RETURNS void AS $$
BEGIN
  UPDATE admin_users 
  SET last_login = NOW() 
  WHERE email = user_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

