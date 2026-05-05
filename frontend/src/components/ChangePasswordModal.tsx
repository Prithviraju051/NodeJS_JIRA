/**
 * components/ChangePasswordModal.tsx — Self-service password change modal
 *
 * Allows any authenticated user to change their own password.
 * Requires the current password to be verified before the change is applied.
 *
 * Flow:
 *   1. User enters current password, new password, and confirmation
 *   2. Client-side check: new password and confirmation must match
 *   3. PATCH /users/me/password is called with { oldPassword, newPassword }
 *   4. Backend verifies oldPassword against the stored bcrypt hash
 *   5. On success, shows a success message and auto-closes after 1.5 s
 *
 * Props:
 *   onClose — callback to close the modal (also triggered by clicking backdrop)
 */

import { useState, FormEvent } from 'react';
import api from '../services/api';

interface Props {
  onClose: () => void;
}

const ChangePasswordModal = ({ onClose }: Props) => {
  const [form, setForm] = useState({ oldPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Client-side match check before hitting the API
    if (form.newPassword !== form.confirm) {
      setError('New passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await api.patch('/users/me/password', {
        oldPassword: form.oldPassword,
        newPassword: form.newPassword,
      });
      setSuccess('Password changed successfully!');
      setForm({ oldPassword: '', newPassword: '', confirm: '' });
      setTimeout(onClose, 1500); // Auto-close after showing success
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Failed to change password');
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
      <div className="card" style={{ width: '100%', maxWidth: 420, padding: 28 }}>
        <div className="flex items-center" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600 }}>Change Password</h3>
          <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={onClose}>✕</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input className="form-input" type="password" placeholder="Enter your current password"
              value={form.oldPassword} onChange={(e) => setForm({ ...form, oldPassword: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input className="form-input" type="password"
              placeholder="Min 8 chars, 1 uppercase, 1 number, 1 symbol"
              value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input className="form-input" type="password" placeholder="Repeat new password"
              value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
          </div>
          <div className="flex gap-2" style={{ marginTop: 4 }}>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Change Password'}
            </button>
            <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
