/**
 * modules/tasks/task.controller.ts — Task management handlers
 *
 * createTask       POST  /tasks                 super_admin, project admin, or project member
 * getTasks         GET   /tasks?project=<id>    role-scoped (see below)
 * getTask          GET   /tasks/:id             any authenticated user
 * updateTaskStatus PATCH /tasks/:id/status      assigned user, project admin, or super_admin
 * assignTask       PATCH /tasks/:id/assign      project admin or super_admin
 * deleteTask       DELETE /tasks/:id            project admin or super_admin
 *
 * Role-scoped getTasks:
 *   super_admin → all tasks (optionally filtered by project query param)
 *   admin       → all tasks in projects they manage
 *   member      → only tasks assigned to them
 *
 * Status transition enforcement:
 *   todo → in-progress → done  (no skipping, no reversing)
 *   Validated by isValidStatusTransition() from utils/validation.ts
 */

import { Response } from 'express';
import { Task } from './task.model';
import { Project } from '../projects/project.model';
import { AuthRequest } from '../../types';
import { sendSuccess, sendError } from '../../utils/response';
import { isValidStatusTransition } from '../../utils/validation';

// ── Helper functions ───────────────────────────────────────────────────────

/** Returns true if the requesting user is a super_admin */
const isSuperAdmin = (req: AuthRequest) => req.user!.role === 'super_admin';

/** Returns true if the requesting user is super_admin OR the projectAdmin of the given project */
const isProjectAdmin = async (req: AuthRequest, projectId: unknown): Promise<boolean> => {
  if (isSuperAdmin(req)) return true;
  const proj = await Project.findById(projectId);
  return proj ? String(proj.projectAdmin) === String(req.user!._id) : false;
};

// ── Route handlers ─────────────────────────────────────────────────────────

/** POST /tasks — create a task within a project */
export const createTask = async (req: AuthRequest, res: Response): Promise<void> => {
  const { title, description, project, assignedTo } = req.body;

  const proj = await Project.findById(project);
  if (!proj) { sendError(res, 'Project not found', 404); return; }

  // Check the caller has access to this project
  const isMember = proj.members.map(String).includes(String(req.user!._id));
  const isProjAdmin = String(proj.projectAdmin) === String(req.user!._id);

  if (!isSuperAdmin(req) && !isProjAdmin && !isMember) {
    sendError(res, 'Not a member of this project', 403); return;
  }

  const task = await Task.create({ title, description, project, assignedTo, createdBy: req.user!._id });
  sendSuccess(res, task, 201, 'Task created');
};

/** GET /tasks — list tasks filtered by the caller's role */
export const getTasks = async (req: AuthRequest, res: Response): Promise<void> => {
  const filter: Record<string, unknown> = {};

  // Optional project filter from query string: GET /tasks?project=<id>
  if (req.query.project) filter.project = req.query.project;

  if (req.user!.role === 'member') {
    // Members only see tasks assigned to them
    filter.assignedTo = req.user!._id;
  } else if (req.user!.role === 'admin') {
    // Project admins see all tasks across their managed projects
    const myProjects = await Project.find({ projectAdmin: req.user!._id }).select('_id');
    const ids = myProjects.map((p) => p._id);
    // Only apply project filter if no specific project was requested
    if (!filter.project) filter.project = { $in: ids };
  }
  // super_admin: no additional filter — sees all tasks

  const tasks = await Task.find(filter)
    .populate('assignedTo', 'name email')
    .populate('createdBy', 'name email')
    .populate('project', 'name');
  sendSuccess(res, tasks);
};

/** GET /tasks/:id — fetch a single task by ID */
export const getTask = async (req: AuthRequest, res: Response): Promise<void> => {
  const task = await Task.findById(req.params.id)
    .populate('assignedTo', 'name email')
    .populate('project', 'name');
  if (!task) { sendError(res, 'Task not found', 404); return; }
  sendSuccess(res, task);
};

/** PATCH /tasks/:id/status — advance the task status one step forward */
export const updateTaskStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  const task = await Task.findById(req.params.id);
  if (!task) { sendError(res, 'Task not found', 404); return; }

  // Only the assigned user, the project admin, or super_admin can update status
  const isAssigned = String(task.assignedTo) === String(req.user!._id);
  const canUpdate = isSuperAdmin(req) || isAssigned || await isProjectAdmin(req, task.project);

  if (!canUpdate) {
    sendError(res, 'Only the assigned user or project admin can update task status', 403); return;
  }

  // Enforce the linear transition: todo → in-progress → done
  if (!isValidStatusTransition(task.status, req.body.status)) {
    sendError(res, `Cannot transition from '${task.status}' to '${req.body.status}'`, 422); return;
  }

  task.status = req.body.status;
  await task.save();
  sendSuccess(res, task, 200, 'Status updated');
};

/** PATCH /tasks/:id/assign — assign the task to a user */
export const assignTask = async (req: AuthRequest, res: Response): Promise<void> => {
  const task = await Task.findById(req.params.id);
  if (!task) { sendError(res, 'Task not found', 404); return; }

  // Only project admin or super_admin can reassign tasks
  if (!await isProjectAdmin(req, task.project)) {
    sendError(res, 'Only project admin or super_admin can assign tasks', 403); return;
  }

  task.assignedTo = req.body.userId;
  await task.save();
  sendSuccess(res, task, 200, 'Task assigned');
};

/** DELETE /tasks/:id — permanently delete a task */
export const deleteTask = async (req: AuthRequest, res: Response): Promise<void> => {
  const task = await Task.findById(req.params.id);
  if (!task) { sendError(res, 'Task not found', 404); return; }

  // Only project admin or super_admin can delete tasks
  if (!await isProjectAdmin(req, task.project)) {
    sendError(res, 'Only project admin or super_admin can delete tasks', 403); return;
  }

  await task.deleteOne();
  sendSuccess(res, null, 200, 'Task deleted');
};
