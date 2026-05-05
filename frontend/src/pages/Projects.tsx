/**
 * pages/Projects.tsx — Project list page
 *
 * Shows all projects visible to the current user (role-scoped by the backend):
 *   super_admin → all projects
 *   admin       → projects where they are the projectAdmin
 *   member      → projects where they are in the members array
 *
 * Each project card links to the ProjectDetail page.
 * super_admin sees a "New Project" button in the top bar.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Project } from '../types';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../components/AppLayout';

const Projects = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    api.get('/projects').then((r) => setProjects(r.data.data));
  }, []);

  return (
    <AppLayout
      title="Projects"
      // Only super_admin can create new projects
      action={
        user?.role === 'super_admin'
          ? <Link to="/projects/new" className="btn btn-primary btn-sm">+ New Project</Link>
          : undefined
      }
    >
      {projects.length === 0 ? (
        <div className="empty card">No projects yet.</div>
      ) : (
        <div className="card-grid">
          {projects.map((p) => (
            <Link key={p._id} to={`/projects/${p._id}`} style={{ textDecoration: 'none' }}>
              <div className="card"
                style={{ cursor: 'pointer', transition: 'border-color 0.15s', height: '100%' }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--primary)')}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}>
                <div className="card-title">{p.name}</div>
                <div className="card-desc">{p.description || 'No description'}</div>
                <hr className="divider" />
                <div className="flex gap-2 items-center" style={{ flexWrap: 'wrap' }}>
                  <span className="text-muted">{p.members.length} member{p.members.length !== 1 ? 's' : ''}</span>
                  {p.projectAdmin && (
                    <span className="badge badge-admin" style={{ marginLeft: 'auto' }}>
                      {p.projectAdmin.name}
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

export default Projects;
