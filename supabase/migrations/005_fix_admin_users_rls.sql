-- Fix RLS policies for admin_users table
-- The issue is that the policy was creating a circular dependency

-- Drop existing policies
DROP POLICY IF EXISTS "Admin users can manage admin_users" ON admin_users;
DROP POLICY IF EXISTS "Authenticated users can read admin_users" ON admin_users;
DROP POLICY IF EXISTS "Super admins can insert admin_users" ON admin_users;
DROP POLICY IF EXISTS "Super admins can delete admin_users" ON admin_users;
DROP POLICY IF EXISTS "Super admins can update admin_users" ON admin_users;

-- Create a simpler, more direct policy for reading
-- Any authenticated user who has an entry in admin_users can read all admin_users
CREATE POLICY "Admin users can read all admin users"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (
    -- Check if the current user's email exists in admin_users
    -- Use a direct subquery to avoid circular dependency
    (SELECT COUNT(*) FROM admin_users WHERE email = (SELECT auth.jwt()->>'email')) > 0
  );

-- Only super_admins can insert new admin users
CREATE POLICY "Super admins can insert admin_users"
  ON admin_users
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM admin_users WHERE email = (SELECT auth.jwt()->>'email')) = 'super_admin'
  );

-- Only super_admins can delete admin users (except themselves)
CREATE POLICY "Super admins can delete admin_users"
  ON admin_users
  FOR DELETE
  TO authenticated
  USING (
    (SELECT role FROM admin_users WHERE email = (SELECT auth.jwt()->>'email')) = 'super_admin'
    AND email != (SELECT auth.jwt()->>'email')
  );

-- Only super_admins can update admin users
CREATE POLICY "Super admins can update admin_users"
  ON admin_users
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM admin_users WHERE email = (SELECT auth.jwt()->>'email')) = 'super_admin'
  )
  WITH CHECK (
    (SELECT role FROM admin_users WHERE email = (SELECT auth.jwt()->>'email')) = 'super_admin'
  );

