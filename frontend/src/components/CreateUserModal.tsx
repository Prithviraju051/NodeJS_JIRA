/**
 * components/CreateUserModal.tsx — Modal for creating a new user
 *
 * Used in two contexts:
 *
 * 1. Global user creation (super_admin flow):
 *    - No projectId prop
 *    - Shows a role dropdown (allowedRoles prop controls options)
 *    - Calls POST /users
 *    - Created user is immediately active with the selected role
 *
 * 2. Project member creation (project admin flow):
 *    - projectId prop is provided
 *    - No role dropdown — always creates a 'member'
 *    - Calls POST /users/project-member
 *    - Created user is immediately active and added to the project
 *
 * Props:
 *   projectId    — if set, activates the project-member flow
 *   allowedRoles — roles to show in the dropdown (global flow only)
 *   onSuccess    — callback fired after successful creation (refresh parent data)
 *   onClose      — callback to close the modal
 *
 * Clicking the backdrop (outside the card) also closes the modal.
 */

import { useState, FormEvent } from 'react';
import api from '../services/api';
import { UserRole } from '../types';

interface Props {
  projectId?: string;
  allowedRoles?: UserRole[];
  onSuccess: () => void;
  onClose: () => void;
}

const CreateUserModal = ({ projectId, allowedRoles, onSuccess, onClose }: Props) => {
  const isProjectFlow = Boolean(projectId); // true = project member creation
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'member' as UserRole });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isProjectFlow) {
        // Create member and auto-add to the project
        await api.post('/users/project-member', { ...form, projectId });
      } else {
        // Create any user with the selected role
        await api.post('/users', form);
      }
      onSuccess(); // Refresh the parent list
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  return (
    // Semi-transparent backdrop — clicking outside closes the modal
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200,
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 440, padding: 28 }}>
        {/* Header */}
        <div className="flex items-center" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600 }}>
            {isProjectFlow ? 'Add New Member to Project' : 'Create New User'}
          </h3>
          <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={onClose}>✕</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="form-input" placeholder="John Doe" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>

          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" type="email" placeholder="john@example.com" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="form-input" type="password"
              placeholder="Min 8 chars, 1 uppercase, 1 number, 1 symbol"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </div>

          {/* Role selector — only shown in the global (super_admin) flow */}
          {!isProjectFlow && allowedRoles && allowedRoles.length > 0 && (
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-select" value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}>
                {allowedRoles.map((r) => (
                  <option key={r} value={r}>{r.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
          )}

          {/* Informational note for the project-member flow */}
          {isProjectFlow && (
            <p className="text-muted" style={{ marginBottom: 16, fontSize: 12 }}>
              This user will be created as a <strong style={{ color: 'var(--text)' }}>member</strong> and automatically added to the project.
            </p>
          )}

          <div className="flex gap-2" style={{ marginTop: 4 }}>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create User'}
            </button>
            <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateUserModal;
