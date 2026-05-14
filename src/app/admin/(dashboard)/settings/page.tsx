import { createClient } from '../../../../lib/supabase/server';
import SettingsClient from './settings-client';

export const metadata = {
  title: 'Settings - Admin Dashboard',
  description: 'Manage admin users and system settings',
};

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

interface AdminUser {
  id: string;
  email: string;
  display_name: string | null;
  role: 'admin' | 'super_admin';
  created_at: string;
  updated_at: string | null;
  last_login: string | null;
  created_by: string | null;
}

export default async function SettingsPage() {
  const supabase = await createClient();

  // Get current user first
  const { data: { user } } = await supabase.auth.getUser();
  
  console.log('Current authenticated user:', user?.email);

  // If no user, show auth error
  if (!user) {
    return (
      <SettingsClient 
        adminUsers={[]} 
        currentUserEmail={''}
        isSuperAdmin={false}
        gtmContainerId={''}
        facebookPixelId={''}
        facebookCapiAccessToken={''}
        facebookCapiTestEventCode={''}
        trackingCustomHtml={''}
        error="You are not authenticated. Please log in again."
      />
    );
  }

  // Fetch all admin users with email preferences
  const { data: adminUsers, error } = await supabase
    .from('admin_users')
    .select('id, email, display_name, role, created_at, updated_at, last_login, created_by, notification_email, receive_sales_emails')
    .order('created_at', { ascending: false });

  console.log('Admin users query result:', { adminUsers, error });

  // Fetch site settings (tracking pixels)
  const { data: siteSettings } = await supabase
    .from('site_settings')
    .select('setting_key, setting_value')
    .in('setting_key', [
      'gtm_container_id',
      'facebook_pixel_id',
      'facebook_capi_access_token',
      'facebook_capi_test_event_code',
      'tracking_custom_html',
    ]);

  const gtmId = siteSettings?.find(s => s.setting_key === 'gtm_container_id')?.setting_value || '';
  const fbPixelId = siteSettings?.find(s => s.setting_key === 'facebook_pixel_id')?.setting_value || '';
  const fbCapiToken = siteSettings?.find(s => s.setting_key === 'facebook_capi_access_token')?.setting_value || '';
  const fbCapiTest = siteSettings?.find(s => s.setting_key === 'facebook_capi_test_event_code')?.setting_value || '';
  const trackingCustomHtml = siteSettings?.find(s => s.setting_key === 'tracking_custom_html')?.setting_value || '';

  if (error) {
    console.error('Error fetching admin users:', error);
    // Return error state to client
    return (
      <SettingsClient 
        adminUsers={[]} 
        currentUserEmail={user.email || ''}
        isSuperAdmin={false}
        gtmContainerId={gtmId}
        facebookPixelId={fbPixelId}
        facebookCapiAccessToken={fbCapiToken}
        facebookCapiTestEventCode={fbCapiTest}
        trackingCustomHtml={trackingCustomHtml}
        error={`Failed to load admin users: ${error.message}. Your email (${user.email}) may not be in the admin_users table.`}
      />
    );
  }

  const currentUserData = adminUsers?.find((u: AdminUser) => u.email === user?.email);
  const isSuperAdmin = currentUserData?.role === 'super_admin';

  console.log('Current user data:', { currentUserData, isSuperAdmin });

  // If user is authenticated but not in admin_users table
  if (!currentUserData) {
    return (
      <SettingsClient 
        adminUsers={adminUsers || []} 
        currentUserEmail={user.email || ''}
        isSuperAdmin={false}
        gtmContainerId={gtmId}
        facebookPixelId={fbPixelId}
        facebookCapiAccessToken={fbCapiToken}
        facebookCapiTestEventCode={fbCapiTest}
        trackingCustomHtml={trackingCustomHtml}
        error={`Your email (${user.email}) is not in the admin_users table. Please ask a super admin to add you.`}
      />
    );
  }

  return (
    <SettingsClient 
      adminUsers={adminUsers || []} 
      currentUserEmail={user.email || ''}
      isSuperAdmin={isSuperAdmin}
      gtmContainerId={gtmId}
      facebookPixelId={fbPixelId}
      facebookCapiAccessToken={fbCapiToken}
      facebookCapiTestEventCode={fbCapiTest}
      trackingCustomHtml={trackingCustomHtml}
    />
  );
}

