'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Shield, User, Mail, Calendar, X } from 'lucide-react';
import { createClient } from '../../../../lib/supabase/client';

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

interface SettingsClientProps {
  adminUsers: AdminUser[];
  currentUserEmail: string;
  isSuperAdmin: boolean;
  error?: string;
}

export default function SettingsClient({ 
  adminUsers: initialAdminUsers, 
  currentUserEmail,
  isSuperAdmin,
  error: initialError 
}: SettingsClientProps) {
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>(initialAdminUsers);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [newUser, setNewUser] = useState({
    email: '',
    display_name: '',
    role: 'admin' as 'admin' | 'super_admin'
  });
  const [error, setError] = useState<string | null>(initialError || null);
  const [success, setSuccess] = useState<string | null>(null);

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

    try {
      const supabase = createClient();
      
      const { data, error: insertError } = await supabase
        .from('admin_users')
        .insert([{
          email: newUser.email,
          display_name: newUser.display_name,
          role: newUser.role
        }])
        .select()
        .single();

      if (insertError) {
        console.error('Error adding user:', insertError);
        setError(insertError.message || 'Failed to add user');
        return;
      }

      // Update local state
      setAdminUsers([data, ...adminUsers]);
      setSuccess('User added successfully!');
      setIsAddModalOpen(false);
      setNewUser({ email: '', display_name: '', role: 'admin' });

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error:', err);
      setError('An unexpected error occurred');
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
      const supabase = createClient();
      
      const { error: deleteError } = await supabase
        .from('admin_users')
        .delete()
        .eq('id', userId);

      if (deleteError) {
        console.error('Error deleting user:', deleteError);
        setError(deleteError.message || 'Failed to delete user');
        setIsDeleting(null);
        return;
      }

      // Update local state
      setAdminUsers(adminUsers.filter(u => u.id !== userId));
      setSuccess('User deleted successfully!');
      setIsDeleting(null);

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error:', err);
      setError('An unexpected error occurred');
      setIsDeleting(null);
    }
  };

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
            Manage admin users and system configuration
          </p>
        </div>
        {isSuperAdmin && (
          <div className="admin-settings-actions">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="admin-button primary"
            >
              <Plus className="w-4 h-4" />
              Add Admin User
            </button>
          </div>
        )}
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

      {/* Admin Users Table */}
      <div className="admin-settings-section">
        <div className="admin-settings-section-header">
          <h2 className="admin-settings-section-title">Admin Users</h2>
          <p className="admin-settings-section-description">
            Manage who has access to the admin dashboard
          </p>
        </div>

        <div className="admin-table-container">
          <table className="admin-users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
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
                  <td>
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
                  <td>
                    <span className={`admin-role-badge ${user.role}`}>
                      <Shield className="w-3 h-3" />
                      {user.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                    </span>
                  </td>
                  <td>
                    <div className="admin-date-cell">
                      <Calendar className="w-4 h-4" />
                      {formatDate(user.last_login)}
                    </div>
                  </td>
                  <td>
                    <div className="admin-date-cell">
                      <Calendar className="w-4 h-4" />
                      {formatDate(user.created_at)}
                    </div>
                  </td>
                  {isSuperAdmin && (
                    <td>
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

      {/* Add User Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="admin-modal-backdrop"
              onClick={() => setIsAddModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="admin-modal"
            >
              <div className="admin-modal-header">
                <h3 className="admin-modal-title">Add Admin User</h3>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="admin-modal-close"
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
                  <label htmlFor="role" className="admin-form-label">
                    Role *
                  </label>
                  <select
                    id="role"
                    value={newUser.role}
                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value as 'admin' | 'super_admin' })}
                    className="admin-form-select"
                  >
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                  <p className="admin-form-help">
                    Super admins can manage other admin users
                  </p>
                </div>

                <div className="admin-modal-footer">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="admin-button secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="admin-button primary">
                    <Plus className="w-4 h-4" />
                    Add User
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

