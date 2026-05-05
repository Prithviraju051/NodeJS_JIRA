/**
 * pages/Profile.tsx — User profile and account settings page
 *
 * Accessible to all authenticated users via the sidebar avatar chip.
 *
 * Sections:
 *   1. Identity card — avatar initials, name, email, role badge
 *   2. Update Name   — PATCH /users/me with { name }
 *   3. Security      — opens ChangePasswordModal (PATCH /users/me/password)
 *   4. Session       — sign out button (clears token and redirects to /login)
 */

import { useState, FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import ChangePasswordModal from '../components/ChangePasswordModal';

/** Maps role strings to their CSS badge classes */
const roleBadge: Record<string, string> = {
  super_admin: 'badge badge-super',
  admin: 'badge badge-admin',
  member: 'badge badge-member',
};

const Profile = () => {
  const { user, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [nameSuccess, setNameSuccess] = useState('');
  const [nameError, setNameError] = useState('');
  const [showPwModal, setShowPwModal] = useState(false);

  // Generate avatar initials from the user's name
  const initials = user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  /** Save the updated display name */
  const saveName = async (e: FormEvent) => {
    e.preventDefault();
    setNameError(''); setNameSuccess('');
    try {
      await api.patch('/users/me', { name });
      setNameSuccess('Name updated. Please re-login to see changes in the sidebar.');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setNameError(msg || 'Failed to update name');
    }
  };

  return (
    <AppLayout title="My Profile">
      {/* Change password modal — shown when the security button is clicked */}
      {showPwModal && <ChangePasswordModal onClose={() => setShowPwModal(false)} />}

      <div style={{ maxWidth: 520 }}>
        {/* ── Identity card ── */}
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="flex items-center gap-3" style={{ marginBottom: 20 }}>
            <div className="avatar" style={{ width: 56, height: 56, fontSize: 20 }}>{initials}</div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 600 }}>{user?.name}</div>
              <div className="text-muted">{user?.email}</div>
            </div>
            <span className={roleBadge[user?.role || 'member']} style={{ marginLeft: 'auto' }}>
              {user?.role?.replace('_', ' ')}
            </span>
          </div>

          {/* ── Update name form ── */}
          <hr className="divider" />
          <p className="section-title" style={{ marginTop: 16 }}>Update Name</p>
          {nameError && <div className="alert alert-error">{nameError}</div>}
          {nameSuccess && <div className="alert alert-success">{nameSuccess}</div>}
          <form onSubmit={saveName}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" value={name}
                onChange={(e) => setName(e.target.value)} required minLength={2} />
            </div>
            <button className="btn btn-primary btn-sm" type="submit">Save Name</button>
          </form>
        </div>

        {/* ── Security section ── */}
        <div className="card">
          <p className="section-title">Security</p>
          <p className="text-muted" style={{ marginBottom: 14 }}>
            Change your password. You'll need to verify your current password first.
          </p>
          <button className="btn btn-ghost" onClick={() => setShowPwModal(true)}>
            🔒 Change Password
          </button>
        </div>

        {/* ── Session / danger zone ── */}
        <div className="card" style={{ marginTop: 16, borderColor: 'rgba(239,68,68,0.3)' }}>
          <p className="section-title" style={{ color: 'var(--danger)' }}>Session</p>
          <p className="text-muted" style={{ marginBottom: 14 }}>Sign out of your account on this device.</p>
          <button className="btn btn-danger btn-sm" onClick={logout}>Sign Out</button>
        </div>
      </div>
    </AppLayout>
  );
};

export default Profile;
