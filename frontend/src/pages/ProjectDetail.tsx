/**
 * pages/ProjectDetail.tsx — Project detail page
 *
 * Two-column layout:
 *   Left  — project info, task list, add task form
 *   Right — members panel with add/remove controls
 *
 * Access:
 *   All project members can view and create tasks.
 *   super_admin and project admin (canManage) can:
 *     - Delete tasks
 *     - Add/remove members
 *     - Create new members via CreateUserModal
 *
 * Data fetched on mount:
 *   GET /projects/:id  — project details with populated members
 *   GET /tasks?project=:id — tasks for this project
 *   GET /users         — all users (only if canManage, for the add-member dropdown)
 *
 * State:
 *   project         — the Project object
 *   tasks           — tasks belonging to this project
 *   allUsers        — all users (used to populate the "add existing member" dropdown)
 *   newTask         — form state for the create task form
 *   memberUserId    — selected user ID in the add-member dropdown
 *   showCreateMember — controls visibility of the CreateUserModal
 */

import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import { Project, Task, TaskStatus, User } from '../types';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../components/AppLayout';
import CreateUserModal from '../components/CreateUserModal';

/** Maps each status to its CSS badge class */
const badgeClass: Record<TaskStatus, string> = {
  'todo': 'badge badge-todo',
  'in-progress': 'badge badge-progress',
  'done': 'badge badge-done',
};

/** Maps each status to the next allowed status (null = terminal) */
const statusFlow: Record<TaskStatus, TaskStatus | null> = {
  'todo': 'in-progress',
  'in-progress': 'done',
  'done': null,
};

const ProjectDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]); // For the add-member dropdown
  const [newTask, setNewTask] = useState({ title: '', description: '', assignedTo: '' });
  const [memberUserId, setMemberUserId] = useState('');
  const [error, setError] = useState('');
  const [taskError, setTaskError] = useState('');
  const [showCreateMember, setShowCreateMember] = useState(false);

  // Determine what the current user is allowed to do
  const isSuperAdmin = user?.role === 'super_admin';
  const isProjectAdmin = project ? String(project.projectAdmin?._id) === String(user?._id) : false;
  const canManage = isSuperAdmin || isProjectAdmin; // Can manage members and delete tasks

  const fetchProject = () => api.get(`/projects/${id}`).then((r) => setProject(r.data.data));
  const fetchTasks = () => api.get(`/tasks?project=${id}`).then((r) => setTasks(r.data.data));

  useEffect(() => {
    fetchProject();
    fetchTasks();
    // Only fetch the full user list if the current user can manage members
    if (canManage) api.get('/users').then((r) => setAllUsers(r.data.data));
  }, [id]);

  /** Create a new task in this project */
  const createTask = async () => {
    setTaskError('');
    try {
      await api.post('/tasks', { ...newTask, project: id });
      setNewTask({ title: '', description: '', assignedTo: '' });
      fetchTasks();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setTaskError(msg || 'Failed to create task');
    }
  };

  /** Add an existing user to the project's member list */
  const addMember = async () => {
    setError('');
    try {
      await api.post(`/projects/${id}/members`, { userId: memberUserId });
      setMemberUserId('');
      fetchProject(); // Refresh to show the new member
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Failed to add member');
    }
  };

  /** Remove a member from the project */
  const removeMember = async (userId: string) => {
    await api.delete(`/projects/${id}/members/${userId}`);
    fetchProject();
  };

  /** Advance a task to the next status */
  const advanceStatus = async (task: Task) => {
    const next = statusFlow[task.status];
    if (!next) return;
    await api.patch(`/tasks/${task._id}/status`, { status: next });
    fetchTasks();
  };

  /** Delete a task after confirmation */
  const deleteTask = async (taskId: string) => {
    if (!confirm('Delete this task?')) return;
    await api.delete(`/tasks/${taskId}`);
    fetchTasks();
  };

  // Show loading state while project data is being fetched
  if (!project) return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: '100vh', background: 'var(--bg)', color: 'var(--text-muted)',
    }}>
      Loading...
    </div>
  );

  // Users not yet in the project (for the add-member dropdown)
  const nonMembers = allUsers.filter((u) => !project.members.find((m) => m._id === u._id));

  return (
    <AppLayout title={project.name}>
      {/* Create member modal — shown when "+ Create New" is clicked */}
      {showCreateMember && (
        <CreateUserModal
          projectId={id}
          onSuccess={() => { fetchProject(); fetchTasks(); }}
          onClose={() => setShowCreateMember(false)}
        />
      )}

      {/* Two-column layout: tasks on the left, members on the right */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, alignItems: 'start' }}>

        {/* ── Left column: project info + tasks ── */}
        <div>
          {/* Project description and admin badge */}
          <div className="card mb-4">
            <p className="text-muted">{project.description || 'No description'}</p>
            {project.projectAdmin && (
              <div style={{ marginTop: 10 }}>
                <span className="text-muted">Project Admin: </span>
                <span className="badge badge-admin">{project.projectAdmin.name}</span>
              </div>
            )}
          </div>

          <div className="page-header">
            <span className="section-title">Tasks</span>
          </div>

          {taskError && <div className="alert alert-error">{taskError}</div>}

          {/* Task table */}
          {tasks.length === 0 ? (
            <div className="empty card" style={{ marginBottom: 16 }}>No tasks yet.</div>
          ) : (
            <div className="card mb-4">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Title</th><th>Status</th><th>Assigned</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {tasks.map((t) => (
                      <tr key={t._id}>
                        <td style={{ fontWeight: 500 }}>{t.title}</td>
                        <td><span className={badgeClass[t.status]}>{t.status}</span></td>
                        <td className="text-muted">{t.assignedTo?.name || '—'}</td>
                        <td>
                          <div className="flex gap-2">
                            {statusFlow[t.status] && (
                              <button className="btn btn-ghost btn-sm" onClick={() => advanceStatus(t)}>
                                → {statusFlow[t.status]}
                              </button>
                            )}
                            {/* Delete only available to project admin and super_admin */}
                            {canManage && (
                              <button className="btn btn-danger btn-sm" onClick={() => deleteTask(t._id)}>✕</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Add task form — available to all project members */}
          <div className="card">
            <p className="section-title">Add Task</p>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input className="form-input" placeholder="Task title" value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" placeholder="Optional description" value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Assign To</label>
              <select className="form-select" value={newTask.assignedTo}
                onChange={(e) => setNewTask({ ...newTask, assignedTo: e.target.value })}>
                <option value="">— Unassigned —</option>
                {project.members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
              </select>
            </div>
            <button className="btn btn-primary" onClick={createTask}>Create Task</button>
          </div>
        </div>

        {/* ── Right column: members panel ── */}
        <div>
          <div className="card">
            <p className="section-title">Members ({project.members.length})</p>

            {/* Member list */}
            {project.members.map((m) => (
              <div key={m._id} className="flex items-center gap-2"
                style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>
                  {m.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {m.name}
                  </div>
                  <div className="text-muted" style={{ fontSize: 11 }}>{m.email}</div>
                </div>
                {/* Remove button — hidden for the project admin themselves */}
                {canManage && String(m._id) !== String(project.projectAdmin?._id) && (
                  <button className="btn btn-danger btn-sm" onClick={() => removeMember(m._id)}>✕</button>
                )}
              </div>
            ))}

            {/* Add member controls — only visible to canManage users */}
            {canManage && (
              <div style={{ marginTop: 16 }}>
                <p className="section-title">Add Member</p>
                {error && <div className="alert alert-error">{error}</div>}

                {/* Dropdown of users not yet in the project */}
                <select className="form-select" value={memberUserId}
                  onChange={(e) => setMemberUserId(e.target.value)} style={{ marginBottom: 8 }}>
                  <option value="">Select existing user</option>
                  {nonMembers.map((u) => (
                    <option key={u._id} value={u._id}>{u.name} ({u.email})</option>
                  ))}
                </select>

                <div className="flex gap-2" style={{ marginTop: 4 }}>
                  {/* Add an existing user to the project */}
                  <button className="btn btn-primary btn-sm" onClick={addMember} disabled={!memberUserId}>
                    Add Existing
                  </button>
                  {/* Create a brand new user and add them to the project */}
                  <button className="btn btn-ghost btn-sm" onClick={() => setShowCreateMember(true)}>
                    + Create New
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default ProjectDetail;
