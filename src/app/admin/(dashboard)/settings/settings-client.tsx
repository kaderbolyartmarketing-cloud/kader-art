'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Trash2,
  Shield,
  User,
  Mail,
  Calendar,
  X,
  BarChart3,
  Users,
  Wallet,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react';
import { createClient } from '../../../../lib/supabase/client';
import AdminRolesManager, { type AdminRoleRecord } from './admin-roles-manager';

type AdminRoleJoin = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  page_keys: string[];
  is_system: boolean;
};

interface AdminUser {
  id: string;
  email: string;
  display_name: string | null;
  role: 'admin' | 'super_admin' | string;
  role_id: string | null;
  auth_user_id: string | null;
  created_at: string;
  updated_at: string | null;
  last_login: string | null;
  created_by: string | null;
  notification_email: string | null;
  receive_sales_emails: boolean;
  admin_roles?: AdminRoleJoin | AdminRoleJoin[] | null;
}

function unwrapRole(joined: AdminUser['admin_roles']): AdminRoleJoin | null {
  if (!joined) return null;
  if (Array.isArray(joined)) return joined[0] ?? null;
  return joined;
}

function roleLabel(user: AdminUser): string {
  const role = unwrapRole(user.admin_roles);
  if (role?.name) return role.name;
  return user.role === 'super_admin' ? 'Super Admin' : 'Admin';
}

function roleSlug(user: AdminUser): string {
  const role = unwrapRole(user.admin_roles);
  return role?.slug ?? (user.role === 'super_admin' ? 'super_admin' : 'admin');
}

interface SettingsClientProps {
  adminUsers: AdminUser[];
  adminRoles: AdminRoleRecord[];
  currentUserEmail: string;
  isSuperAdmin: boolean;
  gtmContainerId: string;
  facebookPixelId: string;
  facebookCapiAccessToken: string;
  facebookCapiTestEventCode: string;
  /** Raw HTML/snippets (trusted); injected on public pages with GTM / FB pixel. */
  trackingCustomHtml: string;
  error?: string;
}

type SettingsTabId = 'tracking' | 'email' | 'users' | 'square';

interface SquareCatalogRow {
  itemId: string;
  itemName: string;
  description?: string;
  variationId: string;
  variationName: string;
  sku?: string;
  priceDollars?: number;
  currency?: string;
}

export default function SettingsClient({ 
  adminUsers: initialAdminUsers,
  adminRoles: initialAdminRoles,
  currentUserEmail,
  isSuperAdmin,
  gtmContainerId: initialGtmId,
  facebookPixelId: initialFbPixelId,
  facebookCapiAccessToken: initialFbCapiToken,
  facebookCapiTestEventCode: initialFbCapiTest,
  trackingCustomHtml: initialTrackingCustomHtml,
  error: initialError 
}: SettingsClientProps) {
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>(initialAdminUsers);
  const [adminRoles, setAdminRoles] = useState<AdminRoleRecord[]>(initialAdminRoles);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isEditingEmail, setIsEditingEmail] = useState<string | null>(null);
  const [editingEmailData, setEditingEmailData] = useState<{
    notification_email: string;
    receive_sales_emails: boolean;
  } | null>(null);
  const defaultRoleId =
    initialAdminRoles.find((r) => r.slug === 'full_admin')?.id ||
    initialAdminRoles.find((r) => r.slug !== 'super_admin')?.id ||
    '';

  const [newUser, setNewUser] = useState({
    email: '',
    display_name: '',
    role_id: defaultRoleId,
    send_magic_link: true,
  });
  const [error, setError] = useState<string | null>(initialError || null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Tracking pixels state
  const [gtmContainerId, setGtmContainerId] = useState(initialGtmId);
  const [facebookPixelId, setFacebookPixelId] = useState(initialFbPixelId);
  const [facebookCapiAccessToken, setFacebookCapiAccessToken] = useState(initialFbCapiToken);
  const [facebookCapiTestEventCode, setFacebookCapiTestEventCode] = useState(initialFbCapiTest);
  const [trackingCustomHtml, setTrackingCustomHtml] = useState(initialTrackingCustomHtml);
  const [isSavingPixels, setIsSavingPixels] = useState(false);

  const [activeTab, setActiveTab] = useState<SettingsTabId>(() =>
    isSuperAdmin ? 'tracking' : 'email'
  );
  const [testingOrderEmail, setTestingOrderEmail] = useState<'customer' | 'sales' | null>(null);

  const [squareCatalogItems, setSquareCatalogItems] = useState<SquareCatalogRow[]>([]);
  const [squareCatalogCursor, setSquareCatalogCursor] = useState<string | null>(null);
  const [squareCatalogLoading, setSquareCatalogLoading] = useState(false);
  const [squareCatalogError, setSquareCatalogError] = useState<string | null>(null);
  const [modalMounted, setModalMounted] = useState(false);

  useEffect(() => {
    setModalMounted(true);
  }, []);

  const loadSquareCatalog = async (append: boolean) => {
    setSquareCatalogLoading(true);
    setSquareCatalogError(null);
    try {
      const params = new URLSearchParams();
      params.set('limit', '50');
      if (append && squareCatalogCursor) {
        params.set('cursor', squareCatalogCursor);
      }
      const res = await fetch(`/api/admin/square/catalog?${params.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSquareCatalogError(typeof data.error === 'string' ? data.error : 'Could not load catalog');
        return;
      }
      const items = (data.items || []) as SquareCatalogRow[];
      setSquareCatalogItems((prev) => (append ? [...prev, ...items] : items));
      setSquareCatalogCursor(
        typeof data.next_cursor === 'string' && data.next_cursor ? data.next_cursor : null
      );
    } catch {
      setSquareCatalogError('Could not load Square catalog');
    } finally {
      setSquareCatalogLoading(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isSuperAdmin) {
      setError('Only super admins can add users');
      return;
    }

    if (!newUser.email || !newUser.display_name) {
      setError('Email and display name are required');
      return;
    }

    if (!newUser.role_id) {
      setError('Please select a role');
      return;
    }

    setIsAddingUser(true);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newUser.email.trim(),
          display_name: newUser.display_name.trim(),
          role_id: newUser.role_id,
          send_magic_link: newUser.send_magic_link,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Failed to add user');
        return;
      }

      const created = data.user as AdminUser;
      setAdminUsers([created, ...adminUsers]);
      setSuccess(
        typeof data.message === 'string'
          ? data.message
          : 'User added. They can sign in with a magic link from the admin login page.'
      );
      setIsAddModalOpen(false);
      setNewUser({
        email: '',
        display_name: '',
        role_id: defaultRoleId,
        send_magic_link: true,
      });

      setTimeout(() => setSuccess(null), 6000);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setIsAddingUser(false);
    }
  };

  const handleDeleteUser = async (userId: string, userEmail: string) => {
    if (!isSuperAdmin) {
      setError('Only super admins can delete users');
      return;
    }

    if (userEmail === currentUserEmail) {
      setError('You cannot delete your own account');
      return;
    }

    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }

    setIsDeleting(userId);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Failed to delete user');
        setIsDeleting(null);
        return;
      }

      setAdminUsers(adminUsers.filter((u) => u.id !== userId));
      setSuccess('User removed from admin access.');
      setIsDeleting(null);

      setTimeout(() => setSuccess(null), 3000);
    } catch {
      setError('An unexpected error occurred');
      setIsDeleting(null);
    }
  };

  const handleEditEmailPreferences = (user: AdminUser) => {
    setIsEditingEmail(user.id);
    setEditingEmailData({
      notification_email: user.notification_email || user.email,
      receive_sales_emails: user.receive_sales_emails || false,
    });
  };

  const handleSaveEmailPreferences = async (userId: string) => {
    if (!editingEmailData) return;

    setError(null);
    setSuccess(null);

    try {
      const supabase = createClient();
      
      const { error: updateError } = await supabase
        .from('admin_users')
        .update({
          notification_email: editingEmailData.notification_email || null,
          receive_sales_emails: editingEmailData.receive_sales_emails,
        })
        .eq('id', userId);

      if (updateError) {
        console.error('Error updating email preferences:', updateError);
        setError(updateError.message || 'Failed to update email preferences');
        return;
      }

      // Update local state
      setAdminUsers(adminUsers.map(u => 
        u.id === userId 
          ? { ...u, ...editingEmailData }
          : u
      ));
      
      setSuccess('Email preferences updated successfully!');
      setIsEditingEmail(null);
      setEditingEmailData(null);

      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error:', err);
      setError('An unexpected error occurred');
    }
  };

  const handleSaveTrackingPixels = async () => {
    if (!isSuperAdmin) {
      setError('Only super admins can update tracking pixels');
      return;
    }

    setIsSavingPixels(true);
    setError(null);
    setSuccess(null);

    try {
      const supabase = createClient();
      
      // Update GTM Container ID
      const { error: gtmError } = await supabase
        .from('site_settings')
        .upsert({
          setting_key: 'gtm_container_id',
          setting_value: gtmContainerId,
          setting_type: 'string',
          description: 'Google Tag Manager Container ID',
          updated_by: currentUserEmail
        }, {
          onConflict: 'setting_key'
        });

      if (gtmError) throw gtmError;

      // Update Facebook Pixel ID
      const { error: fbError } = await supabase
        .from('site_settings')
        .upsert({
          setting_key: 'facebook_pixel_id',
          setting_value: facebookPixelId,
          setting_type: 'string',
          description: 'Facebook Pixel ID',
          updated_by: currentUserEmail
        }, {
          onConflict: 'setting_key'
        });

      if (fbError) throw fbError;

      const { error: capiTokenError } = await supabase
        .from('site_settings')
        .upsert({
          setting_key: 'facebook_capi_access_token',
          setting_value: facebookCapiAccessToken,
          setting_type: 'string',
          description: 'Facebook Conversions API access token',
          updated_by: currentUserEmail
        }, {
          onConflict: 'setting_key'
        });

      if (capiTokenError) throw capiTokenError;

      const { error: capiTestError } = await supabase
        .from('site_settings')
        .upsert({
          setting_key: 'facebook_capi_test_event_code',
          setting_value: facebookCapiTestEventCode,
          setting_type: 'string',
          description: 'Optional Facebook CAPI test event code',
          updated_by: currentUserEmail
        }, {
          onConflict: 'setting_key'
        });

      if (capiTestError) throw capiTestError;

      const { error: customHtmlError } = await supabase
        .from('site_settings')
        .upsert(
          {
            setting_key: 'tracking_custom_html',
            setting_value: trackingCustomHtml,
            setting_type: 'string',
            description: 'Custom HTML / third-party snippets with GTM and Facebook Pixel',
            updated_by: currentUserEmail,
          },
          { onConflict: 'setting_key' }
        );

      if (customHtmlError) throw customHtmlError;

      setSuccess('Tracking pixels updated successfully! Changes will take effect after page reload.');
      
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      console.error('Error saving tracking pixels:', err);
      setError('Failed to save tracking pixels');
    } finally {
      setIsSavingPixels(false);
    }
  };

  const handleTestOrderEmail = async (template: 'customer' | 'sales') => {
    setTestingOrderEmail(template);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/admin/settings/test-order-emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ template }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Failed to send test email');
        return;
      }
      setSuccess(
        template === 'customer'
          ? 'Customer confirmation test email sent. Check your inbox.'
          : 'Kader (sales) confirmation test email sent. Check your inbox.'
      );
      setTimeout(() => setSuccess(null), 6000);
    } catch {
      setError('Failed to send test email');
    } finally {
      setTestingOrderEmail(null);
    }
  };

  const visibleTabs = (
    [
      { id: 'tracking' as const, label: 'Tracking & Analytics', icon: BarChart3, superOnly: true },
      { id: 'email' as const, label: 'Email Integration', icon: Mail },
      { id: 'users' as const, label: 'Admin Users', icon: Users },
      { id: 'square' as const, label: 'Square Integration', icon: Wallet },
    ] satisfies ReadonlyArray<{
      id: SettingsTabId
      label: string
      icon: LucideIcon
      superOnly?: boolean
    }>
  ).filter((t) => !t.superOnly || isSuperAdmin);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="admin-settings">
      {/* Header */}
      <div className="admin-settings-header">
        <div className="admin-settings-title-section">
          <h1 className="admin-settings-title">Settings</h1>
          <p className="admin-settings-subtitle">
            Configure integrations, email delivery, payments, and admin access
          </p>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="admin-message error"
        >
          {error}
        </motion.div>
      )}

      {success && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="admin-message success"
        >
          {success}
        </motion.div>
      )}

      <div className="admin-settings-tablist" role="tablist" aria-label="Settings sections">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className="admin-settings-tab"
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tracking & Analytics */}
      {activeTab === 'tracking' && isSuperAdmin && (
        <div className="admin-settings-section">
          <div className="admin-settings-section-header">
            <h2 className="admin-settings-section-title">Tracking & Analytics</h2>
            <p className="admin-settings-section-description">
              Configure Google Tag Manager and Facebook Pixel for storefront and checkout pages (excludes admin pages)
            </p>
          </div>
          
          <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Google Tag Manager */}
              <div>
                <label htmlFor="gtm_container_id" className="admin-form-label" style={{ marginBottom: '8px', display: 'block' }}>
                  Google Tag Manager Container ID
                </label>
                <input
                  type="text"
                  id="gtm_container_id"
                  value={gtmContainerId}
                  onChange={(e) => setGtmContainerId(e.target.value)}
                  className="admin-form-input text-black"
                  placeholder="GTM-XXXXXXX"
                  style={{ maxWidth: '400px' }}
                />
                <p className="admin-form-help" style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
                  Your GTM container ID (format: GTM-XXXXXXX). Leave blank to disable.
                  <a 
                    href="https://tagmanager.google.com/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ color: '#2563eb', marginLeft: '4px' }}
                  >
                    Find your ID →
                  </a>
                </p>
              </div>

              {/* Facebook Pixel */}
              <div>
                <label htmlFor="facebook_pixel_id" className="admin-form-label" style={{ marginBottom: '8px', display: 'block' }}>
                  Facebook Pixel ID
                </label>
                <input
                  type="text"
                  id="facebook_pixel_id"
                  value={facebookPixelId}
                  onChange={(e) => setFacebookPixelId(e.target.value)}
                  className="admin-form-input text-black"
                  placeholder="1234567890123456"
                  style={{ maxWidth: '400px' }}
                />
                <p className="admin-form-help" style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
                  Your Facebook Pixel ID (15-16 digit number). Leave blank to disable.
                  <a 
                    href="https://www.facebook.com/business/help/952192354843755" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ color: '#2563eb', marginLeft: '4px' }}
                  >
                    Find your ID →
                  </a>
                </p>
              </div>

              <div>
                <label htmlFor="facebook_capi_access_token" className="admin-form-label" style={{ marginBottom: '8px', display: 'block' }}>
                  Facebook Conversions API access token
                </label>
                <input
                  type="password"
                  id="facebook_capi_access_token"
                  value={facebookCapiAccessToken}
                  onChange={(e) => setFacebookCapiAccessToken(e.target.value)}
                  autoComplete="off"
                  className="admin-form-input text-black"
                  placeholder="Server-side token from Events Manager"
                  style={{ maxWidth: '480px' }}
                />
                <p className="admin-form-help" style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
                  Used only on the server for Meta Conversions API. Pair with the Pixel ID above. Leave blank to disable CAPI.
                </p>
              </div>

              <div>
                <label htmlFor="facebook_capi_test_event_code" className="admin-form-label" style={{ marginBottom: '8px', display: 'block' }}>
                  Facebook CAPI test event code (optional)
                </label>
                <input
                  type="text"
                  id="facebook_capi_test_event_code"
                  value={facebookCapiTestEventCode}
                  onChange={(e) => setFacebookCapiTestEventCode(e.target.value)}
                  className="admin-form-input text-black"
                  placeholder="TEST12345"
                  style={{ maxWidth: '320px' }}
                />
                <p className="admin-form-help" style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
                  From Meta Events Manager → Test Events. Remove for production traffic only showing in live streams.
                </p>
              </div>

              <div>
                <label htmlFor="tracking_custom_html" className="admin-form-label" style={{ marginBottom: '8px', display: 'block' }}>
                  Custom HTML (optional)
                </label>
                <textarea
                  id="tracking_custom_html"
                  value={trackingCustomHtml}
                  onChange={(e) => setTrackingCustomHtml(e.target.value)}
                  className="admin-form-input text-black"
                  placeholder={'<!-- e.g. TikTok Pixel, LinkedIn Insight, extra script tags -->\n<script>...</script>'}
                  rows={10}
                  spellCheck={false}
                  style={{ maxWidth: '100%', width: '100%', fontFamily: 'ui-monospace, monospace', fontSize: '13px' }}
                />
                <p className="admin-form-help" style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
                  Injected at the end of the public storefront body together with GTM and Facebook (after those scripts load).{' '}
                  <strong>Super-admin only</strong> — treat as trusted code. Leave empty to disable.
                </p>
              </div>

              {/* Info box */}
              <div style={{ 
                background: '#eff6ff', 
                border: '1px solid #bfdbfe', 
                borderRadius: '6px', 
                padding: '12px',
                fontSize: '13px',
                color: '#1e40af'
              }}>
                <strong>Where tracking is enabled:</strong>
                <ul style={{ marginTop: '8px', marginLeft: '20px', lineHeight: '1.6' }}>
                  <li>All public storefront pages (home, artist, artwork, contact, etc.)</li>
                  <li>Checkout and payment pages</li>
                  <li>Product detail pages</li>
                </ul>
                <p style={{ marginTop: '8px' }}>
                  <strong>Where tracking is disabled:</strong> Admin dashboard pages (/admin/*)
                </p>
              </div>

              {/* Save button */}
              <div>
                <button
                  onClick={handleSaveTrackingPixels}
                  disabled={isSavingPixels}
                  className="admin-button primary"
                >
                  {isSavingPixels ? 'Saving...' : 'Save Tracking Settings'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Email Integration */}
      {activeTab === 'email' && (
        <div className="admin-settings-section">
          <div className="admin-settings-section-header">
            <h2 className="admin-settings-section-title">Email Integration</h2>
            <p className="admin-settings-section-description">
              Sales routing, Resend delivery, and sample order confirmation emails
            </p>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '20px', margin: '0 1.5rem 1.5rem' }}>
            <label className="admin-form-label" style={{ marginBottom: '8px', display: 'block' }}>
              Default sales email (Kader copy)
            </label>
            <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '6px', padding: '12px', color: '#6b7280', fontSize: '14px' }}>
              Configure via{' '}
              <code style={{ background: '#ffffff', padding: '2px 6px', borderRadius: '4px', color: '#111827' }}>
                DEFAULT_SALES_EMAIL
              </code>{' '}
              in your deployment environment
            </div>
            <p className="admin-form-help" style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
              Receives the same admin sale notification as opted-in admins, in addition to per-user notification settings below.
            </p>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '20px', margin: '0 1.5rem 1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#111827', marginBottom: '8px' }}>
              Resend (transactional email)
            </h3>
            <p className="admin-form-help" style={{ marginBottom: '16px', fontSize: '13px', color: '#6b7280' }}>
              Production sends require{' '}
              <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>RESEND_API_KEY</code>,{' '}
              <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>RESEND_FROM_EMAIL</code>, and{' '}
              <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>RESEND_FROM_NAME</code>{' '}
              on the server. Send a test to your login address to preview both templates.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => handleTestOrderEmail('customer')}
                disabled={testingOrderEmail !== null}
                className="admin-button secondary"
              >
                {testingOrderEmail === 'customer' ? 'Sending…' : 'Send test customer confirmation'}
              </button>
              <button
                type="button"
                onClick={() => handleTestOrderEmail('sales')}
                disabled={testingOrderEmail !== null}
                className="admin-button primary"
              >
                {testingOrderEmail === 'sales' ? 'Sending…' : 'Send test Kader (sales) confirmation'}
              </button>
            </div>
            <p className="admin-form-help" style={{ marginTop: '12px', fontSize: '12px', color: '#6b7280' }}>
              Delivered to <strong>{currentUserEmail || 'your account email'}</strong>. Uses sample line items and a test order id (subject lines include TEST).
            </p>
          </div>
        </div>
      )}

      {/* Admin Users */}
      {activeTab === 'users' && (
        <div className="admin-settings-section">
          <div
            className="admin-settings-section-header"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '16px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h2 className="admin-settings-section-title">Admin Users</h2>
              <p className="admin-settings-section-description">
                Manage who has access to the admin dashboard. New users are added to Supabase Auth and
                receive a magic link to sign in.
              </p>
            </div>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="admin-button primary"
              >
                <Plus className="w-4 h-4" />
                Add Admin User
              </button>
            )}
          </div>

          {isSuperAdmin && (
            <AdminRolesManager initialRoles={adminRoles} onRolesChange={setAdminRoles} />
          )}

        <div className="admin-table-container" style={{ marginTop: isSuperAdmin ? 24 : 0 }}>
          <table className="admin-users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Auth</th>
                <th>Email Notifications</th>
                <th>Last Login</th>
                <th>Created</th>
                {isSuperAdmin && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {adminUsers.map((user) => (
                <motion.tr
                  key={user.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className={user.email === currentUserEmail ? 'current-user' : ''}
                >
                  <td data-label="User">
                    <div className="admin-user-cell">
                      <div className="admin-user-avatar">
                        <User className="w-5 h-5" />
                      </div>
                      <div className="admin-user-info">
                        <div className="admin-user-name">{user.display_name || user.email}</div>
                        <div className="admin-user-email">
                          <Mail className="w-3 h-3" />
                          {user.email}
                          {user.email === currentUserEmail && (
                            <span className="admin-user-badge">You</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td data-label="Role">
                    <span className={`admin-role-badge ${roleSlug(user)}`}>
                      <Shield className="w-3 h-3" />
                      {roleLabel(user)}
                    </span>
                  </td>
                  <td data-label="Auth">
                    {user.auth_user_id ? (
                      <span className="admin-auth-badge linked">Linked</span>
                    ) : (
                      <span className="admin-auth-badge pending" title="Links automatically on first magic-link sign-in">
                        Pending
                      </span>
                    )}
                  </td>
                  <td data-label="Notifications">
                    {isEditingEmail === user.id ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '200px' }}>
                        <input
                          type="email"
                          value={editingEmailData?.notification_email || ''}
                          onChange={(e) => setEditingEmailData({
                            ...editingEmailData!,
                            notification_email: e.target.value
                          })}
                          placeholder="Notification email"
                          className="admin-form-input"
                          style={{ fontSize: '12px', padding: '6px' }}
                        />
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                          <input
                            type="checkbox"
                            checked={editingEmailData?.receive_sales_emails || false}
                            onChange={(e) => setEditingEmailData({
                              ...editingEmailData!,
                              receive_sales_emails: e.target.checked
                            })}
                          />
                          Receive sales emails
                        </label>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            onClick={() => handleSaveEmailPreferences(user.id)}
                            className="admin-button primary"
                            style={{ fontSize: '11px', padding: '4px 8px' }}
                          >
                            Save
                          </button>
                          <button
                            onClick={() => {
                              setIsEditingEmail(null);
                              setEditingEmailData(null);
                            }}
                            className="admin-button secondary"
                            style={{ fontSize: '11px', padding: '4px 8px' }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>
                          {user.notification_email || user.email}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px' }}>
                          {user.receive_sales_emails ? (
                            <span style={{ color: '#16a34a', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              ✓ Sales emails enabled
                            </span>
                          ) : (
                            <span style={{ color: '#6b7280' }}>Sales emails disabled</span>
                          )}
                        </div>
                        {(user.email === currentUserEmail || isSuperAdmin) && (
                          <button
                            onClick={() => handleEditEmailPreferences(user)}
                            className="admin-button secondary"
                            style={{ fontSize: '11px', padding: '4px 8px', marginTop: '4px' }}
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                  <td data-label="Last login">
                    <div className="admin-date-cell">
                      <Calendar className="w-4 h-4" />
                      {formatDate(user.last_login)}
                    </div>
                  </td>
                  <td data-label="Created">
                    <div className="admin-date-cell">
                      <Calendar className="w-4 h-4" />
                      {formatDate(user.created_at)}
                    </div>
                  </td>
                  {isSuperAdmin && (
                    <td data-label="Actions">
                      {user.email !== currentUserEmail ? (
                        <button
                          onClick={() => handleDeleteUser(user.id, user.email)}
                          disabled={isDeleting === user.id}
                          className="admin-delete-button"
                        >
                          <Trash2 className="w-4 h-4" />
                          {isDeleting === user.id ? 'Deleting...' : 'Delete'}
                        </button>
                      ) : (
                        <span className="admin-action-disabled">-</span>
                      )}
                    </td>
                  )}
                </motion.tr>
              ))}
            </tbody>
          </table>

          {adminUsers.length === 0 && !error && (
            <div className="admin-empty-state">
              <User className="w-12 h-12" />
              <p>No admin users found</p>
              <p className="text-sm text-gray-500 mt-2">
                Make sure you&apos;ve run the migration and added at least one admin user.
              </p>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Square Integration */}
      {activeTab === 'square' && (
        <div className="admin-settings-section">
          <div className="admin-settings-section-header">
            <h2 className="admin-settings-section-title">Square Integration</h2>
            <p className="admin-settings-section-description">
              Embedded checkout, webhooks, and read-only access to your Square Item Library (Catalog API)
            </p>
          </div>
          <div style={{ padding: '0 1.5rem 1.5rem', fontSize: '14px', color: '#374151', lineHeight: 1.6 }}>
            <ul style={{ margin: '0 0 16px 1.25rem', padding: 0 }}>
              <li style={{ marginBottom: '8px' }}>
                <strong>Web Payments (client):</strong>{' '}
                <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>NEXT_PUBLIC_SQUARE_APPLICATION_ID</code>,{' '}
                <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>NEXT_PUBLIC_SQUARE_LOCATION_ID</code>,{' '}
                <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>NEXT_PUBLIC_SQUARE_ENVIRONMENT</code>{' '}
                (sandbox or production; must match the application ID).
              </li>
              <li style={{ marginBottom: '8px' }}>
                <strong>Payments API (server):</strong>{' '}
                <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>SQUARE_ACCESS_TOKEN</code>{' '}
                (never expose to the browser). Required for the Item Library below.
              </li>
              <li style={{ marginBottom: '8px' }}>
                <strong>Webhooks:</strong>{' '}
                <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>SQUARE_WEBHOOK_SECRET</code>{' '}
                for verifying signatures on your site&apos;s webhook URL (e.g.{' '}
                <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>/api/webhooks/square</code>
                ).
              </li>
            </ul>
            <p style={{ margin: '0 0 24px', color: '#6b7280', fontSize: '13px' }}>
              Configure variables in Netlify (or your host) and redeploy so Next.js picks up public keys at build time where required.
            </p>

            <div
              style={{
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                padding: '16px',
                background: '#fafafa',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#111827', flex: '1 1 auto' }}>
                  Item Library (Square Catalog)
                </h3>
                <button
                  type="button"
                  onClick={() => loadSquareCatalog(false)}
                  disabled={squareCatalogLoading}
                  className="admin-button primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <RefreshCw className={`w-4 h-4 ${squareCatalogLoading ? 'animate-spin' : ''}`} aria-hidden />
                  {squareCatalogItems.length === 0 ? 'Load items' : 'Refresh'}
                </button>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#6b7280' }}>
                Read-only list from Square&apos;s Catalog API (same merchant as your access token). Your webshop builds orders from your own product catalog; this view helps verify Square POS/catalog items and SKUs.
              </p>
              {squareCatalogError && (
                <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#b91c1c' }}>{squareCatalogError}</p>
              )}
              {squareCatalogItems.length > 0 && (
                <div className="admin-table-container" style={{ marginBottom: squareCatalogCursor ? '12px' : 0 }}>
                  <table className="admin-users-table">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Variation</th>
                        <th>SKU</th>
                        <th>Price</th>
                        <th>Catalog IDs</th>
                      </tr>
                    </thead>
                    <tbody>
                      {squareCatalogItems.map((row, idx) => (
                        <tr key={`${row.itemId}-${row.variationId || 'v'}-${idx}`}>
                          <td data-label="Item">
                            <div style={{ fontWeight: 500, color: '#111827' }}>{row.itemName}</div>
                            {row.description ? (
                              <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px', maxWidth: '100%' }}>
                                {row.description.length > 120 ? `${row.description.slice(0, 120)}…` : row.description}
                              </div>
                            ) : null}
                          </td>
                          <td data-label="Variation" style={{ fontSize: '13px' }}>
                            {row.variationName}
                          </td>
                          <td
                            data-label="SKU"
                            style={{ fontSize: '13px', fontFamily: 'ui-monospace, monospace' }}
                          >
                            {row.sku || '—'}
                          </td>
                          <td data-label="Price" style={{ fontSize: '13px' }}>
                            {typeof row.priceDollars === 'number'
                              ? new Intl.NumberFormat('en-US', {
                                  style: 'currency',
                                  currency: row.currency || 'USD',
                                }).format(row.priceDollars)
                              : '—'}
                          </td>
                          <td
                            data-label="Catalog IDs"
                            style={{
                              fontSize: '11px',
                              color: '#6b7280',
                              fontFamily: 'ui-monospace, monospace',
                              wordBreak: 'break-all',
                            }}
                          >
                            item: {row.itemId}
                            <br />
                            var: {row.variationId || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {squareCatalogCursor && (
                <button
                  type="button"
                  onClick={() => loadSquareCatalog(true)}
                  disabled={squareCatalogLoading}
                  className="admin-button secondary"
                >
                  Load more
                </button>
              )}
              {!squareCatalogLoading && squareCatalogItems.length === 0 && !squareCatalogError && (
                <p style={{ margin: 0, fontSize: '13px', color: '#9ca3af' }}>
                  Click &quot;Load items&quot; to fetch catalog rows from Square.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add User Modal — portaled so it centers on the viewport */}
      {modalMounted &&
        createPortal(
          <AnimatePresence>
            {isAddModalOpen && (
              <div className="admin-modal-portal" role="dialog" aria-modal="true" aria-labelledby="add-admin-user-title">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="admin-modal-backdrop"
                  onClick={() => setIsAddModalOpen(false)}
                />
                <div className="admin-modal-layer">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 12 }}
                    className="admin-modal"
                  >
                    <div className="admin-modal-header">
                      <h3 id="add-admin-user-title" className="admin-modal-title">
                        Add Admin User
                      </h3>
                      <button
                        onClick={() => setIsAddModalOpen(false)}
                        className="admin-modal-close"
                        type="button"
                        aria-label="Close"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <form onSubmit={handleAddUser} className="admin-modal-form">
                      <div className="admin-form-group">
                        <label htmlFor="display_name" className="admin-form-label">
                          Display Name *
                        </label>
                        <input
                          type="text"
                          id="display_name"
                          value={newUser.display_name}
                          onChange={(e) => setNewUser({ ...newUser, display_name: e.target.value })}
                          className="admin-form-input"
                          placeholder="John Doe"
                          required
                        />
                      </div>

                      <div className="admin-form-group">
                        <label htmlFor="email" className="admin-form-label">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          id="email"
                          value={newUser.email}
                          onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                          className="admin-form-input"
                          placeholder="john@example.com"
                          required
                        />
                      </div>

                      <div className="admin-form-group">
                        <label htmlFor="role_id" className="admin-form-label">
                          Role *
                        </label>
                        <select
                          id="role_id"
                          value={newUser.role_id}
                          onChange={(e) => setNewUser({ ...newUser, role_id: e.target.value })}
                          className="admin-form-select"
                          required
                        >
                          {adminRoles.map((role) => (
                            <option key={role.id} value={role.id}>
                              {role.name}
                            </option>
                          ))}
                        </select>
                        <p className="admin-form-help">
                          Roles control which admin pages this user can access. Super admins can manage users and roles.
                        </p>
                      </div>

                      <label className="admin-new-product-checkbox" style={{ marginBottom: 8 }}>
                        <input
                          type="checkbox"
                          checked={newUser.send_magic_link}
                          onChange={(e) => setNewUser({ ...newUser, send_magic_link: e.target.checked })}
                          disabled={isAddingUser}
                        />
                        <span>Send magic link / invite email via Supabase Auth</span>
                      </label>

                      <div className="admin-modal-footer">
                        <button
                          type="button"
                          onClick={() => setIsAddModalOpen(false)}
                          className="admin-button secondary"
                          disabled={isAddingUser}
                        >
                          Cancel
                        </button>
                        <button type="submit" className="admin-button primary" disabled={isAddingUser}>
                          <Plus className="w-4 h-4" />
                          {isAddingUser ? 'Adding...' : 'Add User'}
                        </button>
                      </div>
                    </form>
                  </motion.div>
                </div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}

