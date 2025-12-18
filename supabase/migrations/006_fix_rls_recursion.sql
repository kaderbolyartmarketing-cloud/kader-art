-- Fix the infinite recursion in admin_users RLS policies
-- The issue: policies were querying admin_users to check permissions on admin_users

-- Step 1: Drop all existing policies
DROP POLICY IF EXISTS "Admin users can manage admin_users" ON admin_users;
DROP POLICY IF EXISTS "Authenticated users can read admin_users" ON admin_users;
DROP POLICY IF EXISTS "Super admins can insert admin_users" ON admin_users;
DROP POLICY IF EXISTS "Super admins can delete admin_users" ON admin_users;
DROP POLICY IF EXISTS "Super admins can update admin_users" ON admin_users;
DROP POLICY IF EXISTS "Admin users can read all admin users" ON admin_users;

-- Step 2: Create helper function with SECURITY DEFINER to bypass RLS
CREATE OR REPLACE FUNCTION is_user_admin(user_email TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  result BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM admin_users 
    WHERE email = user_email
  ) INTO result;
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 3: Create helper function to check if user is super admin
CREATE OR REPLACE FUNCTION is_user_super_admin(user_email TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  result BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM admin_users 
    WHERE email = user_email 
    AND role = 'super_admin'
  ) INTO result;
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 4: Create new policies using the helper functions

-- Any authenticated user who is in admin_users can read all admin users
CREATE POLICY "Admins can read all admin users"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (
    is_user_admin(auth.jwt()->>'email')
  );

-- Only super admins can insert new admin users
CREATE POLICY "Super admins can insert admin users"
  ON admin_users
  FOR INSERT
  TO authenticated
  WITH CHECK (
    is_user_super_admin(auth.jwt()->>'email')
  );

-- Only super admins can delete admin users (but not themselves)
CREATE POLICY "Super admins can delete other admin users"
  ON admin_users
  FOR DELETE
  TO authenticated
  USING (
    is_user_super_admin(auth.jwt()->>'email')
    AND email != auth.jwt()->>'email'
  );

-- Only super admins can update admin users
CREATE POLICY "Super admins can update admin users"
  ON admin_users
  FOR UPDATE
  TO authenticated
  USING (
    is_user_super_admin(auth.jwt()->>'email')
  )
  WITH CHECK (
    is_user_super_admin(auth.jwt()->>'email')
  );

-- Grant execute permissions on the helper functions
GRANT EXECUTE ON FUNCTION is_user_admin(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION is_user_super_admin(TEXT) TO authenticated;

