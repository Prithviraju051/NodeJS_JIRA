/**
 * modules/projects/project.routes.ts — Project API routes
 *
 * All routes require authentication (router.use(authenticate)).
 *
 * Access levels:
 *   Any authenticated user  → GET / and GET /:id (results are role-scoped in controller)
 *   super_admin only        → POST /, PATCH /:id/admin, DELETE /:id
 *   super_admin or project admin → POST /:id/members, DELETE /:id/members/:userId
 *
 * authorizeProjectAdmin middleware checks if the caller is super_admin OR
 * the designated projectAdmin of the specific project being accessed.
 */

import { Router } from 'express';
import {
  createProject, getProjects, getProject,
  addMember, removeMember, setProjectAdmin, deleteProject,
} from './project.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize, authorizeProjectAdmin } from '../../middleware/role.middleware';

const router = Router();

// Apply authentication to all project routes
router.use(authenticate);

// ── Read routes (role-scoped in controller) ────────────────────────────────
router.get('/', getProjects);
router.get('/:id', getProject);

// ── super_admin only ───────────────────────────────────────────────────────
router.post('/', authorize('super_admin'), createProject);
router.patch('/:id/admin', authorize('super_admin'), setProjectAdmin);
router.delete('/:id', authorize('super_admin'), deleteProject);

// ── super_admin OR project admin ───────────────────────────────────────────
router.post('/:id/members', authorizeProjectAdmin, addMember);
router.delete('/:id/members/:userId', authorizeProjectAdmin, removeMember);

export default router;
