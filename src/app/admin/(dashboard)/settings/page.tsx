import { createClient } from '../../../../lib/supabase/server';
import { getAdminSession } from '@/lib/auth/admin-session';
import SettingsClient from './settings-client';

export const metadata = {
  title: 'Settings - Admin Dashboard',
  description: 'Manage admin users and system settings',
};

export const dynamic = 'force-dynamic';

const ADMIN_USER_SELECT = `
  id,
  email,
  display_name,
  role,
  role_id,
  auth_user_id,
  created_at,
  updated_at,
  last_login,
  created_by,
  notification_email,
  receive_sales_emails,
  admin_roles (
    id,
    slug,
    name,
    description,
    page_keys,
    is_system
  )
`;

export default async function SettingsPage() {
  const supabase = await createClient();
  const session = await getAdminSession();

  const siteSettingsPromise = supabase
    .from('site_settings')
    .select('setting_key, setting_value')
    .in('setting_key', [
      'gtm_container_id',
      'facebook_pixel_id',
      'facebook_capi_access_token',
      'facebook_capi_test_event_code',
      'tracking_custom_html',
    ]);

  const rolesPromise = supabase
    .from('admin_roles')
    .select('id, slug, name, description, page_keys, is_system')
    .order('name');

  const [{ data: siteSettings }, { data: adminRoles }] = await Promise.all([
    siteSettingsPromise,
    rolesPromise,
  ]);

  const gtmId = siteSettings?.find((s) => s.setting_key === 'gtm_container_id')?.setting_value || '';
  const fbPixelId = siteSettings?.find((s) => s.setting_key === 'facebook_pixel_id')?.setting_value || '';
  const fbCapiToken =
    siteSettings?.find((s) => s.setting_key === 'facebook_capi_access_token')?.setting_value || '';
  const fbCapiTest =
    siteSettings?.find((s) => s.setting_key === 'facebook_capi_test_event_code')?.setting_value || '';
  const trackingCustomHtml =
    siteSettings?.find((s) => s.setting_key === 'tracking_custom_html')?.setting_value || '';

  if (!session) {
    return (
      <SettingsClient
        adminUsers={[]}
        adminRoles={adminRoles || []}
        currentUserEmail=""
        isSuperAdmin={false}
        gtmContainerId={gtmId}
        facebookPixelId={fbPixelId}
        facebookCapiAccessToken={fbCapiToken}
        facebookCapiTestEventCode={fbCapiTest}
        trackingCustomHtml={trackingCustomHtml}
        error="You are not authenticated. Please log in again."
      />
    );
  }

  const { data: adminUsers, error } = await supabase
    .from('admin_users')
    .select(ADMIN_USER_SELECT)
    .order('created_at', { ascending: false });

  if (error) {
    return (
      <SettingsClient
        adminUsers={[]}
        adminRoles={adminRoles || []}
        currentUserEmail={session.user.email}
        isSuperAdmin={session.isSuperAdmin}
        gtmContainerId={gtmId}
        facebookPixelId={fbPixelId}
        facebookCapiAccessToken={fbCapiToken}
        facebookCapiTestEventCode={fbCapiTest}
        trackingCustomHtml={trackingCustomHtml}
        error={`Failed to load admin users: ${error.message}`}
      />
    );
  }

  return (
    <SettingsClient
      adminUsers={adminUsers || []}
      adminRoles={adminRoles || []}
      currentUserEmail={session.user.email}
      isSuperAdmin={session.isSuperAdmin}
      gtmContainerId={gtmId}
      facebookPixelId={fbPixelId}
      facebookCapiAccessToken={fbCapiToken}
      facebookCapiTestEventCode={fbCapiTest}
      trackingCustomHtml={trackingCustomHtml}
    />
  );
}
