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
  Save,
  Send,
  ExternalLink,
  Info,
  Check,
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
    <div className="admin-settings admin-dash">
      <header className="admin-dash-header admin-settings-header">
        <div className="admin-dash-heading">
          <span className="admin-dash-eyebrow">Workspace / Settings</span>
          <h1 className="admin-settings-title">Settings</h1>
          <p className="admin-settings-subtitle">
            Configure integrations, email delivery, payments, and admin access.
          </p>
        </div>
        <div className="admin-settings-identity" aria-label="Signed in as">
          <span className="admin-settings-identity-avatar"><User aria-hidden /></span>
          <span>
            <strong>{currentUserEmail || 'Not signed in'}</strong>
            <small>{isSuperAdmin ? 'Super admin' : 'Admin'}</small>
          </span>
        </div>
      </header>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="admin-settings-notice is-error"
          role="alert"
        >
          {error}
        </motion.div>
      )}

      {success && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="admin-settings-notice is-ok"
          role="status"
        >
          <Check aria-hidden /> {success}
        </motion.div>
      )}

      <div className="admin-settings-tablist" role="tablist" aria-label="Settings sections">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              id={`settings-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`settings-panel-${tab.id}`}
              className="admin-settings-tab"
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon aria-hidden />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tracking & Analytics */}
      {activeTab === 'tracking' && isSuperAdmin && (
        <section
          id="settings-panel-tracking"
          role="tabpanel"
          aria-labelledby="settings-tab-tracking"
          className="admin-settings-panel"
        >
          <div className="admin-settings-panel-head">
            <span className="admin-settings-panel-icon"><BarChart3 aria-hidden /></span>
            <div>
              <h2>Tracking &amp; Analytics</h2>
              <p>Google Tag Manager, Meta Pixel, and Conversions API for storefront and checkout pages. Admin pages are excluded.</p>
            </div>
          </div>

          <div className="admin-settings-panel-body">
            <div className="admin-settings-fields">
              <div className="admin-settings-field">
                <label htmlFor="gtm_container_id" className="admin-form-label">
                  Google Tag Manager container ID
                </label>
                <input
                  type="text"
                  id="gtm_container_id"
                  value={gtmContainerId}
                  onChange={(e) => setGtmContainerId(e.target.value)}
                  className="admin-form-input"
                  placeholder="GTM-XXXXXXX"
                />
                <p className="admin-form-help">
                  Format: GTM-XXXXXXX. Leave blank to disable.{' '}
                  <a href="https://tagmanager.google.com/" target="_blank" rel="noopener noreferrer" className="admin-settings-link">
                    Find your ID <ExternalLink aria-hidden />
                  </a>
                </p>
              </div>

              <div className="admin-settings-field">
                <label htmlFor="facebook_pixel_id" className="admin-form-label">
                  Facebook Pixel ID
                </label>
                <input
                  type="text"
                  id="facebook_pixel_id"
                  value={facebookPixelId}
                  onChange={(e) => setFacebookPixelId(e.target.value)}
                  className="admin-form-input"
                  placeholder="1234567890123456"
                />
                <p className="admin-form-help">
                  15–16 digit number. Leave blank to disable.{' '}
                  <a href="https://www.facebook.com/business/help/952192354843755" target="_blank" rel="noopener noreferrer" className="admin-settings-link">
                    Find your ID <ExternalLink aria-hidden />
                  </a>
                </p>
              </div>

              <div className="admin-settings-field">
                <label htmlFor="facebook_capi_access_token" className="admin-form-label">
                  Facebook Conversions API access token
                </label>
                <input
                  type="password"
                  id="facebook_capi_access_token"
                  value={facebookCapiAccessToken}
                  onChange={(e) => setFacebookCapiAccessToken(e.target.value)}
                  autoComplete="off"
                  className="admin-form-input"
                  placeholder="Server-side token from Events Manager"
                />
                <p className="admin-form-help">
                  Used only on the server. Pair with the Pixel ID above; leave blank to disable CAPI.
                </p>
              </div>

              <div className="admin-settings-field">
                <label htmlFor="facebook_capi_test_event_code" className="admin-form-label">
                  Facebook CAPI test event code <span>(optional)</span>
                </label>
                <input
                  type="text"
                  id="facebook_capi_test_event_code"
                  value={facebookCapiTestEventCode}
                  onChange={(e) => setFacebookCapiTestEventCode(e.target.value)}
                  className="admin-form-input"
                  placeholder="TEST12345"
                />
                <p className="admin-form-help">
                  From Meta Events Manager → Test Events. Remove before sending production traffic.
                </p>
              </div>
            </div>

            <div className="admin-settings-field is-full">
              <label htmlFor="tracking_custom_html" className="admin-form-label">
                Custom HTML <span>(optional)</span>
              </label>
              <textarea
                id="tracking_custom_html"
                value={trackingCustomHtml}
                onChange={(e) => setTrackingCustomHtml(e.target.value)}
                className="admin-form-input admin-settings-code-input"
                placeholder={'<!-- e.g. TikTok Pixel, LinkedIn Insight, extra script tags -->\n<script>...</script>'}
                rows={9}
                spellCheck={false}
              />
              <p className="admin-form-help">
                Injected at the end of the public storefront body after GTM and Facebook load.{' '}
                <strong>Super-admin only</strong> — treat as trusted code. Leave empty to disable.
              </p>
            </div>

            <div className="admin-settings-callout">
              <Info aria-hidden />
              <div>
                <strong>Where tracking runs</strong>
                <p>All public storefront pages, product detail pages, and checkout. Admin dashboard pages (<code>/admin/*</code>) never load tracking.</p>
              </div>
            </div>

            <div className="admin-settings-panel-actions">
              <button
                onClick={handleSaveTrackingPixels}
                disabled={isSavingPixels}
                className="admin-dash-button admin-dash-button--primary"
                type="button"
              >
                <Save aria-hidden />
                {isSavingPixels ? 'Saving…' : 'Save tracking settings'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Email Integration */}
      {activeTab === 'email' && (
        <section
          id="settings-panel-email"
          role="tabpanel"
          aria-labelledby="settings-tab-email"
          className="admin-settings-panel"
        >
          <div className="admin-settings-panel-head">
            <span className="admin-settings-panel-icon"><Mail aria-hidden /></span>
            <div>
              <h2>Email Integration</h2>
              <p>Sales routing, Resend delivery, and sample order confirmation emails.</p>
            </div>
          </div>

          <div className="admin-settings-panel-body">
            <div className="admin-settings-subcard">
              <h3>Default sales email</h3>
              <p className="admin-settings-subcard-text">
                Receives the same sale notification as opted-in admins, in addition to the per-user
                preferences on the Admin Users tab.
              </p>
              <div className="admin-settings-env">
                <span>Environment variable</span>
                <code>DEFAULT_SALES_EMAIL</code>
              </div>
            </div>

            <div className="admin-settings-subcard">
              <h3>Resend (transactional email)</h3>
              <p className="admin-settings-subcard-text">
                Production sends require these server variables. Send a test to your login address to
                preview both templates.
              </p>
              <div className="admin-settings-env-list">
                <code>RESEND_API_KEY</code>
                <code>RESEND_FROM_EMAIL</code>
                <code>RESEND_FROM_NAME</code>
              </div>
              <div className="admin-settings-inline-actions">
                <button
                  type="button"
                  onClick={() => handleTestOrderEmail('customer')}
                  disabled={testingOrderEmail !== null}
                  className="admin-dash-button admin-dash-button--secondary"
                >
                  <Send aria-hidden />
                  {testingOrderEmail === 'customer' ? 'Sending…' : 'Test customer confirmation'}
                </button>
                <button
                  type="button"
                  onClick={() => handleTestOrderEmail('sales')}
                  disabled={testingOrderEmail !== null}
                  className="admin-dash-button admin-dash-button--primary"
                >
                  <Send aria-hidden />
                  {testingOrderEmail === 'sales' ? 'Sending…' : 'Test sales confirmation'}
                </button>
              </div>
              <p className="admin-form-help">
                Delivered to <strong>{currentUserEmail || 'your account email'}</strong> with sample line
                items and a test order ID. Subject lines include “TEST”.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Admin Users */}
      {activeTab === 'users' && (
        <section
          id="settings-panel-users"
          role="tabpanel"
          aria-labelledby="settings-tab-users"
          className="admin-settings-panel"
        >
          <div className="admin-settings-panel-head">
            <span className="admin-settings-panel-icon"><Users aria-hidden /></span>
            <div>
              <h2>Admin Users</h2>
              <p>
                Manage who can access the dashboard. New users are added to Supabase Auth and receive a
                magic link to sign in.
              </p>
            </div>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="admin-dash-button admin-dash-button--primary admin-settings-panel-cta"
              >
                <Plus aria-hidden />
                Add admin user
              </button>
            )}
          </div>

          {isSuperAdmin && (
            <div className="admin-settings-panel-body admin-settings-roles">
              <AdminRolesManager initialRoles={adminRoles} onRolesChange={setAdminRoles} />
            </div>
          )}

          <div className="admin-settings-table-heading">
            <h3>Team members</h3>
            <p>{adminUsers.length} {adminUsers.length === 1 ? 'user' : 'users'} with dashboard access</p>
          </div>

          <div className="admin-table-container">
            <table className="admin-users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Auth</th>
                  <th>Notifications</th>
                  <th>Last login</th>
                  <th>Created</th>
                  {isSuperAdmin && <th><span className="sr-only">Actions</span></th>}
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
                        <div className="admin-user-avatar" aria-hidden>
                          {(user.display_name || user.email).trim().charAt(0).toUpperCase()}
                        </div>
                        <div className="admin-user-info">
                          <div className="admin-user-name">
                            {user.display_name || user.email}
                            {user.email === currentUserEmail && (
                              <span className="admin-user-badge">You</span>
                            )}
                          </div>
                          <div className="admin-user-email">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="Role">
                      <span className={`admin-role-badge ${roleSlug(user)}`}>
                        <Shield aria-hidden />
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
                        <div className="admin-settings-pref-editor">
                          <label className="sr-only" htmlFor={`notify-${user.id}`}>Notification email</label>
                          <input
                            id={`notify-${user.id}`}
                            type="email"
                            value={editingEmailData?.notification_email || ''}
                            onChange={(e) => setEditingEmailData({
                              ...editingEmailData!,
                              notification_email: e.target.value
                            })}
                            placeholder="Notification email"
                            className="admin-form-input"
                          />
                          <label className="admin-settings-pref-check">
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
                          <div className="admin-settings-pref-actions">
                            <button
                              type="button"
                              onClick={() => handleSaveEmailPreferences(user.id)}
                              className="admin-dash-button admin-dash-button--primary"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsEditingEmail(null);
                                setEditingEmailData(null);
                              }}
                              className="admin-dash-button admin-dash-button--secondary"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="admin-settings-pref">
                          <span className="admin-settings-pref-email">{user.notification_email || user.email}</span>
                          <span className={`admin-settings-pref-state${user.receive_sales_emails ? ' is-on' : ''}`}>
                            {user.receive_sales_emails ? <Check aria-hidden /> : null}
                            {user.receive_sales_emails ? 'Sales emails on' : 'Sales emails off'}
                          </span>
                          {(user.email === currentUserEmail || isSuperAdmin) && (
                            <button
                              type="button"
                              onClick={() => handleEditEmailPreferences(user)}
                              className="admin-settings-pref-edit"
                            >
                              Edit preferences
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td data-label="Last login">
                      <div className="admin-date-cell">
                        <Calendar aria-hidden />
                        {formatDate(user.last_login)}
                      </div>
                    </td>
                    <td data-label="Created">
                      <div className="admin-date-cell">
                        <Calendar aria-hidden />
                        {formatDate(user.created_at)}
                      </div>
                    </td>
                    {isSuperAdmin && (
                      <td data-label="Actions" className="admin-settings-row-actions">
                        {user.email !== currentUserEmail ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(user.id, user.email)}
                            disabled={isDeleting === user.id}
                            className="admin-delete-button"
                          >
                            <Trash2 aria-hidden />
                            {isDeleting === user.id ? 'Removing…' : 'Remove'}
                          </button>
                        ) : (
                          <span className="admin-action-disabled">—</span>
                        )}
                      </td>
                    )}
                  </motion.tr>
                ))}
              </tbody>
            </table>

            {adminUsers.length === 0 && !error && (
              <div className="admin-empty-state">
                <User aria-hidden />
                <p>No admin users found</p>
                <p className="admin-empty-state-help">
                  Run the admin migration and add at least one admin user.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Square Integration */}
      {activeTab === 'square' && (
        <section
          id="settings-panel-square"
          role="tabpanel"
          aria-labelledby="settings-tab-square"
          className="admin-settings-panel"
        >
          <div className="admin-settings-panel-head">
            <span className="admin-settings-panel-icon"><Wallet aria-hidden /></span>
            <div>
              <h2>Square Integration</h2>
              <p>Embedded checkout, webhooks, and read-only access to your Square Item Library.</p>
            </div>
          </div>

          <div className="admin-settings-panel-body">
            <div className="admin-settings-env-grid">
              <div className="admin-settings-subcard">
                <h3>Web Payments <span>client</span></h3>
                <div className="admin-settings-env-list">
                  <code>NEXT_PUBLIC_SQUARE_APPLICATION_ID</code>
                  <code>NEXT_PUBLIC_SQUARE_LOCATION_ID</code>
                  <code>NEXT_PUBLIC_SQUARE_ENVIRONMENT</code>
                </div>
                <p className="admin-settings-subcard-text">Sandbox or production; must match the application ID.</p>
              </div>
              <div className="admin-settings-subcard">
                <h3>Payments API <span>server</span></h3>
                <div className="admin-settings-env-list">
                  <code>SQUARE_ACCESS_TOKEN</code>
                </div>
                <p className="admin-settings-subcard-text">Never exposed to the browser. Required for the Item Library below.</p>
              </div>
              <div className="admin-settings-subcard">
                <h3>Webhooks <span>server</span></h3>
                <div className="admin-settings-env-list">
                  <code>SQUARE_WEBHOOK_SECRET</code>
                  <code>/api/webhooks/square</code>
                </div>
                <p className="admin-settings-subcard-text">Verifies signatures on your site&apos;s webhook URL.</p>
              </div>
            </div>

            <div className="admin-settings-callout">
              <Info aria-hidden />
              <div>
                <strong>Deploying changes</strong>
                <p>Set these variables in Cloudflare (Worker, Settings, Build, Variables and secrets, and the runtime Variables and secrets) and start a new build so Next.js picks up public keys at build time.</p>
              </div>
            </div>

            <div className="admin-settings-subcard admin-settings-catalog">
              <div className="admin-settings-subcard-head">
                <div>
                  <h3>Item Library</h3>
                  <p className="admin-settings-subcard-text">
                    Read-only list from Square&apos;s Catalog API. Use it to verify POS items and SKUs; your
                    storefront builds orders from its own product catalog.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => loadSquareCatalog(false)}
                  disabled={squareCatalogLoading}
                  className="admin-dash-button admin-dash-button--secondary"
                >
                  <RefreshCw className={squareCatalogLoading ? 'is-spinning' : undefined} aria-hidden />
                  {squareCatalogItems.length === 0 ? 'Load items' : 'Refresh'}
                </button>
              </div>

              {squareCatalogError && (
                <p className="admin-settings-inline-error" role="alert">{squareCatalogError}</p>
              )}

              {squareCatalogItems.length > 0 && (
                <div className="admin-table-container admin-settings-catalog-table">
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
                            <div className="admin-settings-catalog-name">{row.itemName}</div>
                            {row.description ? (
                              <div className="admin-settings-catalog-desc">
                                {row.description.length > 120 ? `${row.description.slice(0, 120)}…` : row.description}
                              </div>
                            ) : null}
                          </td>
                          <td data-label="Variation">{row.variationName}</td>
                          <td data-label="SKU" className="admin-settings-mono">{row.sku || '—'}</td>
                          <td data-label="Price">
                            {typeof row.priceDollars === 'number'
                              ? new Intl.NumberFormat('en-US', {
                                  style: 'currency',
                                  currency: row.currency || 'USD',
                                }).format(row.priceDollars)
                              : '—'}
                          </td>
                          <td data-label="Catalog IDs" className="admin-settings-mono admin-settings-catalog-ids">
                            <span>item: {row.itemId}</span>
                            <span>var: {row.variationId || '—'}</span>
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
                  className="admin-dash-button admin-dash-button--secondary"
                >
                  Load more
                </button>
              )}

              {!squareCatalogLoading && squareCatalogItems.length === 0 && !squareCatalogError && (
                <div className="admin-settings-catalog-empty">
                  <Wallet aria-hidden />
                  <p>No items loaded yet. Choose <strong>Load items</strong> to fetch your Square catalog.</p>
                </div>
              )}
            </div>
          </div>
        </section>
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
                      <div className="admin-settings-modal-title">
                        <span><Users aria-hidden /></span>
                        <div>
                          <h3 id="add-admin-user-title" className="admin-modal-title">
                            Add admin user
                          </h3>
                          <p>They&apos;ll receive a magic link to sign in.</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setIsAddModalOpen(false)}
                        className="admin-modal-close"
                        type="button"
                        aria-label="Close"
                      >
                        <X aria-hidden />
                      </button>
                    </div>

                    <form onSubmit={handleAddUser} className="admin-modal-form">
                      <div className="admin-form-group">
                        <label htmlFor="display_name" className="admin-form-label">
                          Display name *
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
                          Email address *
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

                      <label className="admin-new-product-checkbox admin-settings-modal-check">
                        <input
                          type="checkbox"
                          checked={newUser.send_magic_link}
                          onChange={(e) => setNewUser({ ...newUser, send_magic_link: e.target.checked })}
                          disabled={isAddingUser}
                        />
                        <span>Send magic link invite via Supabase Auth</span>
                      </label>

                      <div className="admin-modal-footer">
                        <button
                          type="button"
                          onClick={() => setIsAddModalOpen(false)}
                          className="admin-dash-button admin-dash-button--secondary"
                          disabled={isAddingUser}
                        >
                          Cancel
                        </button>
                        <button type="submit" className="admin-dash-button admin-dash-button--primary" disabled={isAddingUser}>
                          <Plus aria-hidden />
                          {isAddingUser ? 'Adding…' : 'Add user'}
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

