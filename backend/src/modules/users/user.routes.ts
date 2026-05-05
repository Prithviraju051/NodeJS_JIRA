/**
 * modules/users/user.routes.ts — User API routes
 *
 * Route ordering is important:
 *   Named paths (/me, /me/password, /project-member) MUST be registered
 *   before parameterised paths (/:id) to prevent Express matching them
 *   as an id value.
 *
 * Access levels:
 *   Any authenticated user  → /me, /me/password
 *   super_admin + admin     → GET /  (user list)
 *   super_admin + admin     → POST /project-member
 *   super_admin only        → POST /, PATCH /:id/*, DELETE /:id
 */

import { Router } from 'express';
import {
  getProfile, updateProfile, changePassword,
  getAllUsers, createUser, createProjectMember,
  approveUser, resetUserPassword, updateUserRole, deleteUser,
} from './user.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/role.middleware';

const router = Router();

// ── Self-service routes (any authenticated user) ───────────────────────────
router.get('/me', authenticate, getProfile);
router.patch('/me', authenticate, updateProfile);
router.patch('/me/password', authenticate, changePassword);

// ── Named sub-routes — must come before /:id patterns ─────────────────────

// Create a new member and auto-add them to a project (super_admin or project admin)
router.post('/project-member', authenticate, authorize('super_admin', 'admin'), createProjectMember);

// ── Admin-accessible routes ────────────────────────────────────────────────

// List users: super_admin sees all, admin sees active users only
router.get('/', authenticate, authorize('super_admin', 'admin'), getAllUsers);

// ── super_admin only routes ────────────────────────────────────────────────
router.post('/', authenticate, authorize('super_admin'), createUser);
router.patch('/:id/approve', authenticate, authorize('super_admin'), approveUser);
router.patch('/:id/reset-password', authenticate, authorize('super_admin'), resetUserPassword);
router.patch('/:id/role', authenticate, authorize('super_admin'), updateUserRole);
router.delete('/:id', authenticate, authorize('super_admin'), deleteUser);

export default router;
