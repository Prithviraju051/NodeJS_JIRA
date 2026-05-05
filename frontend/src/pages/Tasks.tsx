/**
 * pages/Tasks.tsx — Task list page
 *
 * Shows all tasks visible to the current user (role-scoped by the backend):
 *   super_admin → all tasks
 *   admin       → tasks in their managed projects
 *   member      → only tasks assigned to them
 *
 * Features:
 *   - Status badge with colour coding
 *   - "→ next status" button to advance a task one step (todo→in-progress→done)
 *   - Delete button (visible to super_admin and admin only)
 *
 * statusFlow defines the allowed one-way transitions for the advance button.
 * badgeClass maps each status to its CSS class for colour coding.
 */

import { useEffect, useState } from 'react';
import api from '../services/api';
import { Task, TaskStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../components/AppLayout';

/** Maps each status to the next allowed status (null = terminal state) */
const statusFlow: Record<TaskStatus, TaskStatus | null> = {
  'todo': 'in-progress',
  'in-progress': 'done',
  'done': null,
};

/** Maps each status to its CSS badge class */
const badgeClass: Record<TaskStatus, string> = {
  'todo': 'badge badge-todo',
  'in-progress': 'badge badge-progress',
  'done': 'badge badge-done',
};

const Tasks = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState('');

  const fetchTasks = () => api.get('/tasks').then((res) => setTasks(res.data.data));
  useEffect(() => { fetchTasks(); }, []);

  /** Advance a task to the next status in the flow */
  const advanceStatus = async (task: Task) => {
    const next = statusFlow[task.status];
    if (!next) return; // Already at terminal state
    try {
      await api.patch(`/tasks/${task._id}/status`, { status: next });
      fetchTasks();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Failed to update status');
    }
  };

  /** Delete a task after confirmation */
  const deleteTask = async (id: string) => {
    if (!confirm('Delete this task?')) return;
    await api.delete(`/tasks/${id}`);
    fetchTasks();
  };

  // Only admins and super_admin can delete tasks
  const canDelete = user?.role === 'super_admin' || user?.role === 'admin';

  return (
    <AppLayout title="Tasks">
      {error && <div className="alert alert-error">{error}</div>}

      {tasks.length === 0 ? (
        <div className="empty card">No tasks found.</div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Project</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task._id}>
                    <td style={{ fontWeight: 500 }}>{task.title}</td>
                    <td className="text-muted">{task.project?.name}</td>
                    <td><span className={badgeClass[task.status]}>{task.status}</span></td>
                    <td className="text-muted">{task.assignedTo?.name || '—'}</td>
                    <td>
                      <div className="flex gap-2">
                        {/* Show advance button only if there's a next status */}
                        {statusFlow[task.status] && (
                          <button className="btn btn-ghost btn-sm" onClick={() => advanceStatus(task)}>
                            → {statusFlow[task.status]}
                          </button>
                        )}
                        {canDelete && (
                          <button className="btn btn-danger btn-sm" onClick={() => deleteTask(task._id)}>
                            Delete
                          </button>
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
    </AppLayout>
  );
};

export default Tasks;
