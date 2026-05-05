/**
 * modules/tasks/task.routes.ts — Task API routes
 *
 * All routes require authentication (router.use(authenticate)).
 * Role-based access is enforced inside the controller functions
 * rather than at the route level, because task permissions depend
 * on project membership and assignment — not just global role.
 *
 * POST /tasks              — create task (project member, admin, or super_admin)
 * GET  /tasks              — list tasks (role-scoped in controller)
 * GET  /tasks/:id          — get single task
 * PATCH /tasks/:id/status  — advance status (assigned user, project admin, super_admin)
 * PATCH /tasks/:id/assign  — assign task to a user (project admin or super_admin)
 * DELETE /tasks/:id        — delete task (project admin or super_admin)
 */

import { Router } from 'express';
import { createTask, getTasks, getTask, updateTaskStatus, assignTask, deleteTask } from './task.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createTaskValidator, updateStatusValidator } from './task.validator';

const router = Router();

// Apply authentication to all task routes
router.use(authenticate);

router.get('/', getTasks);
router.get('/:id', getTask);
router.post('/', validate(createTaskValidator), createTask);
router.patch('/:id/status', validate(updateStatusValidator), updateTaskStatus);
router.patch('/:id/assign', assignTask);
router.delete('/:id', deleteTask);

export default router;
