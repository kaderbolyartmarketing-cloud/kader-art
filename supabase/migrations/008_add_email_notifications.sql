-- Add email notification preferences to admin_users table
ALTER TABLE admin_users 
ADD COLUMN IF NOT EXISTS notification_email TEXT,
ADD COLUMN IF NOT EXISTS receive_sales_emails BOOLEAN DEFAULT false;

-- Create index for sales email preferences
CREATE INDEX IF NOT EXISTS idx_admin_users_sales_emails ON admin_users(receive_sales_emails) WHERE receive_sales_emails = true;

-- Add comment for clarity
COMMENT ON COLUMN admin_users.notification_email IS 'Email address to receive notifications (can be different from login email)';
COMMENT ON COLUMN admin_users.receive_sales_emails IS 'Whether this admin should receive sales confirmation emails';

