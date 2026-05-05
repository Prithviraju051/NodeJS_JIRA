/**
 * components/ResetPasswordModal.tsx — Admin password reset modal
 *
 * Allows super_admin to force-reset any user's password without knowing
 * the current one. Cannot be used to reset another super_admin's password.
 *
 * Flow:
 *   1. super_admin clicks "🔑 Reset PW" on a user row in AdminUsers
 *   2. Modal opens showing the target user's name and email
 *   3. Admin enters and confirms the new password
 *   4. Client-side check: both fields must match
 *   5. PATCH /users/:id/reset-password is called with { newPassword }
 *   6. On success, shows a success message and auto-closes after 1.5 s
 *
 * Props:
 *   user    — the User whose password is being reset (for display purposes)
 *   onClose — callback to close the modal
 */

import { useState, FormEvent } from 'react';
import api from '../services/api';
import { User } from '../types';

interface Props {
  user: User;
  onClose: () => void;
}

const ResetPasswordModal = ({ user, onClose }: Props) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');

    // Client-side match check before hitting the API
    if (newPassword !== confirm) { setError('Passwords do not match'); return; }

    setLoading(true);
    try {
      await api.patch(`/users/${user._id}/reset-password`, { newPassword });
      setSuccess(`Password reset for ${user.name}`);
      setTimeout(onClose, 1500); // Auto-close after showing success
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    // Backdrop — clicking outside closes the modal
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200,
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 400, padding: 28 }}>
        <div className="flex items-center" style={{ marginBottom: 6 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600 }}>Reset Password</h3>
          <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={onClose}>✕</button>
        </div>

        {/* Show who is being reset so the admin doesn't make a mistake */}
        <p className="text-muted" style={{ marginBottom: 20 }}>
          Setting a new password for{' '}
          <strong style={{ color: 'var(--text)' }}>{user.name}</strong> ({user.email})
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input className="form-input" type="password"
              placeholder="Min 8 chars, 1 uppercase, 1 number, 1 symbol"
              value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <input className="form-input" type="password" placeholder="Repeat new password"
              value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          </div>
          <div className="flex gap-2" style={{ marginTop: 4 }}>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
            <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ResetPasswordModal;
