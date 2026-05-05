/**
 * pages/NewProject.tsx — Create project form (super_admin only)
 *
 * Allows super_admin to create a new project and optionally assign
 * a project admin at creation time.
 *
 * On mount, fetches all active users to populate the project admin dropdown.
 * On submit, calls POST /projects with { name, description, projectAdminId }.
 * On success, navigates to the new project's detail page.
 */

import { useState, FormEvent, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { User } from '../types';
import AppLayout from '../components/AppLayout';

const NewProject = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', description: '', projectAdminId: '' });
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Fetch active users to populate the project admin dropdown
  useEffect(() => {
    api.get('/users').then((r) =>
      setUsers(r.data.data.filter((u: User) => u.status === 'active'))
    );
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/projects', form);
      // Navigate to the newly created project's detail page
      navigate(`/projects/${res.data.data._id}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout title="New Project">
      <div style={{ maxWidth: 520 }}>
        <div className="card">
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Project Name</label>
              <input className="form-input" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required placeholder="e.g. Website Redesign" />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="What is this project about?" />
            </div>
            <div className="form-group">
              <label className="form-label">Project Admin</label>
              {/* Optional — can be assigned later via the project detail page */}
              <select className="form-select" value={form.projectAdminId}
                onChange={(e) => setForm({ ...form, projectAdminId: e.target.value })}>
                <option value="">— Assign later —</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button className="btn btn-primary" type="submit" disabled={loading}>
                {loading ? 'Creating...' : 'Create Project'}
              </button>
              <button className="btn btn-ghost" type="button" onClick={() => navigate(-1)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
};

export default NewProject;
