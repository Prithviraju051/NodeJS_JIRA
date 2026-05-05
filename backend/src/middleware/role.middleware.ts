/**
 * middleware/role.middleware.ts — Role-based access control (RBAC) middleware
 *
 * Two exported middleware factories:
 *
 * authorize(...roles)
 *   Simple role check — passes if req.user.role is in the allowed list.
 *   Used for routes that are restricted to specific global roles
 *   (e.g. super_admin only, or super_admin + admin).
 *
 * authorizeProjectAdmin
 *   Project-scoped check — passes if the user is super_admin OR is the
 *   designated projectAdmin of the project identified by req.params.id.
 *   Used for member management routes where the project admin should have
 *   the same rights as super_admin within their own project.
 */

import { Response, NextFunction } from 'express';
import { AuthRequest, UserRole } from '../types';
import { sendError } from '../utils/response';

/**
 * Returns middleware that allows only users whose role is in `roles`.
 * Must be used after `authenticate` so req.user is populated.
 *
 * Example: authorize('super_admin', 'admin')
 */
export const authorize = (...roles: UserRole[]) =>
  (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      sendError(res, 'Forbidden: insufficient permissions', 403);
      return;
    }
    next();
  };

/**
 * Middleware that allows super_admin unconditionally, or any user who is
 * the projectAdmin of the project in req.params.id.
 *
 * Requires req.params.id to be the project's MongoDB ObjectId.
 */
export const authorizeProjectAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  // super_admin bypasses the project-level check
  if (req.user?.role === 'super_admin') { next(); return; }

  // Lazy-import to avoid circular dependency issues
  const { Project } = await import('../modules/projects/project.model');
  const project = await Project.findById(req.params.id);
  if (!project) { sendError(res, 'Project not found', 404); return; }

  // Compare ObjectIds as strings to avoid reference equality issues
  if (String(project.projectAdmin) !== String(req.user!._id)) {
    sendError(res, 'Forbidden: project admin access required', 403);
    return;
  }
  next();
};
