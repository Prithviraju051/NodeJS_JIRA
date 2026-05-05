/**
 * pages/Dashboard.tsx — Home page after login
 *
 * Shows:
 *   - A welcome message with the user's name
 *   - Four stat cards: total projects, tasks by status (todo / in-progress / done)
 *   - A grid of project cards linking to each project's detail page
 *   - A "New Project" button for super_admin
 *
 * Data is fetched on mount:
 *   GET /projects — role-scoped (super_admin: all; admin: managed; member: assigned)
 *   GET /tasks    — role-scoped (super_admin: all; admin: project tasks; member: assigned)
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Project, Task } from '../types';
import AppLayout from '../components/AppLayout';

const Dashboard = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  // Fetch projects and tasks in parallel on mount
  useEffect(() => {
    api.get('/projects').then((r) => setProjects(r.data.data));
    api.get('/tasks').then((r) => setTasks(r.data.data));
  }, []);

  // Compute task counts for the stat cards
  const todo = tasks.filter((t) => t.status === 'todo').length;
  const inProgress = tasks.filter((t) => t.status === 'in-progress').length;
  const done = tasks.filter((t) => t.status === 'done').length;

  return (
    <AppLayout title="Dashboard">
      <div style={{ marginBottom: 28 }}>
        <p className="text-muted">Welcome back, <strong style={{ color: 'var(--text)' }}>{user?.name}</strong></p>
      </div>

      {/* ── Stat cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 14, marginBottom: 32 }}>
        {[
          { label: 'Projects',    value: projects.length, color: 'var(--primary)' },
          { label: 'To Do',       value: todo,            color: '#94a3b8'        },
          { label: 'In Progress', value: inProgress,      color: 'var(--warning)' },
          { label: 'Done',        value: done,            color: 'var(--success)' },
        ].map((s) => (
          <div key={s.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div className="text-muted" style={{ marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── Projects section ── */}
      <div className="page-header">
        <span className="section-title">Projects</span>
        {/* Only super_admin can create projects */}
        {user?.role === 'super_admin' && (
          <Link to="/projects/new" className="btn btn-primary btn-sm">+ New Project</Link>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="empty card">No projects assigned yet.</div>
      ) : (
        <div className="card-grid">
          {projects.map((p) => (
            <Link key={p._id} to={`/projects/${p._id}`} style={{ textDecoration: 'none' }}>
              <div className="card"
                style={{ cursor: 'pointer', transition: 'border-color 0.15s' }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--primary)')}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}>
                <div className="card-title">{p.name}</div>
                <div className="card-desc">{p.description || 'No description'}</div>
                <div className="flex gap-2 items-center">
                  <span className="text-muted">{p.members.length} member{p.members.length !== 1 ? 's' : ''}</span>
                  {p.projectAdmin && (
                    <span className="badge badge-admin" style={{ marginLeft: 'auto' }}>
                      Admin: {p.projectAdmin.name}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </AppLayout>
  );
};

export default Dashboard;
