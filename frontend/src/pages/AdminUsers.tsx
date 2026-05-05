/**
 * pages/AdminUsers.tsx — User management page (super_admin only)
 *
 * Displays all users in a table with the following actions per row:
 *   - Approve    — activate a pending account (shown only for pending users)
 *   - Role select — inline dropdown to promote/demote between admin and member
 *                   (hidden for super_admin rows to prevent accidental demotion)
 *   - 🔑 Reset PW — opens ResetPasswordModal to force-set the user's password
 *   - Delete     — permanently removes the user (hidden for super_admin rows)
 *
 * Top bar has a "+ Create User" button that opens CreateUserModal,
 * allowing super_admin to create any user with any role directly.
 *
 * State:
 *   users       — list of all users fetched from GET /users
 *   showCreate  — controls visibility of the CreateUserModal
 *   resetTarget — the User whose password is being reset (null = modal closed)
 */

import { useEffect, useState } from 'react';
import api from '../services/api';
import { User } from '../types';
import AppLayout from '../components/AppLayout';
import CreateUserModal from '../components/CreateUserModal';
import ResetPasswordModal from '../components/ResetPasswordModal';

/** Maps role strings to their CSS badge classes */
const roleBadge: Record<string, string> = {
  super_admin: 'badge badge-super',
  admin: 'badge badge-admin',
  member: 'badge badge-member',
};

const AdminUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [resetTarget, setResetTarget] = useState<User | null>(null); // null = modal closed

  const fetchUsers = () => api.get('/users').then((r) => setUsers(r.data.data));
  useEffect(() => { fetchUsers(); }, []);

  /** Activate a pending user account */
  const approve = async (id: string) => {
    await api.patch(`/users/${id}/approve`);
    fetchUsers();
  };

  /** Change a user's role via the inline dropdown */
  const setRole = async (id: string, role: string) => {
    try {
      await api.patch(`/users/${id}/role`, { role });
      fetchUsers();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Failed to update role');
    }
  };

  /** Permanently delete a user after confirmation */
  const remove = async (id: string) => {
    if (!confirm('Delete this user?')) return;
    await api.delete(`/users/${id}`);
    fetchUsers();
  };

  return (
    <AppLayout
      title="User Management"
      action={
        <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
          + Create User
        </button>
      }
    >
      {/* Create user modal — shown when showCreate is true */}
      {showCreate && (
        <CreateUserModal
          allowedRoles={['member', 'admin', 'super_admin']}
          onSuccess={fetchUsers}
          onClose={() => setShowCreate(false)}
        />
      )}

      {/* Reset password modal — shown when a user row's Reset PW button is clicked */}
      {resetTarget && (
        <ResetPasswordModal
          user={resetTarget}
          onClose={() => setResetTarget(null)}
        />
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div className="flex items-center gap-2">
                      {/* Avatar circle with initials */}
                      <div className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>
                        {u.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)}
                      </div>
                      <span style={{ fontWeight: 500 }}>{u.name}</span>
                    </div>
                  </td>
                  <td className="text-muted">{u.email}</td>
                  <td>
                    {/* super_admin role is shown as a static badge — cannot be changed */}
                    {u.role === 'super_admin' ? (
                      <span className={roleBadge[u.role]}>super admin</span>
                    ) : (
                      <select
                        className="form-select"
                        style={{ width: 'auto', padding: '3px 8px', fontSize: 12 }}
                        value={u.role}
                        onChange={(e) => setRole(u._id, e.target.value)}
                      >
                        <option value="member">member</option>
                        <option value="admin">admin</option>
                      </select>
                    )}
                  </td>
                  <td>
                    <span className={u.status === 'active' ? 'badge badge-active' : 'badge badge-pending'}>
                      {u.status}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-2">
                      {/* Approve button — only shown for pending accounts */}
                      {u.status === 'pending' && (
                        <button className="btn btn-primary btn-sm" onClick={() => approve(u._id)}>
                          Approve
                        </button>
                      )}
                      {/* Reset PW and Delete — hidden for super_admin rows */}
                      {u.role !== 'super_admin' && (
                        <>
                          <button className="btn btn-ghost btn-sm"
                            onClick={() => setResetTarget(u)} title="Reset password">
                            🔑 Reset PW
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => remove(u._id)}>
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
};

export default AdminUsers;
