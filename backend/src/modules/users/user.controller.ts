/**
 * modules/users/user.controller.ts — User management handlers
 *
 * Self-service (any authenticated user):
 *   getProfile         GET  /users/me           — return own profile
 *   updateProfile      PATCH /users/me          — update own name
 *   changePassword     PATCH /users/me/password — change own password (requires old password)
 *
 * Admin-accessible (super_admin + admin):
 *   getAllUsers        GET  /users               — list users (super_admin: all; admin: active only)
 *
 * super_admin only:
 *   createUser         POST  /users              — create any user with any role, immediately active
 *   createProjectMember POST /users/project-member — create a member and auto-add to a project
 *   approveUser        PATCH /users/:id/approve  — activate a pending account
 *   resetUserPassword  PATCH /users/:id/reset-password — force-set a user's password
 *   updateUserRole     PATCH /users/:id/role     — promote/demote between admin and member
 *   deleteUser         DELETE /users/:id         — permanently remove a user
 */

import { Response } from 'express';
import { User } from './user.model';
import { AuthRequest } from '../../types';
import { sendSuccess, sendError } from '../../utils/response';
import { validateEmail, validatePassword, validateName } from '../../utils/validation';

// ── Self-service endpoints ─────────────────────────────────────────────────

/** GET /users/me — returns the authenticated user's profile */
export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  sendSuccess(res, req.user);
};

/** PATCH /users/me — update allowed profile fields (currently only name) */
export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  // Whitelist updatable fields to prevent mass-assignment attacks
  const allowed = ['name'];
  const updates: Record<string, unknown> = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  const user = await User.findByIdAndUpdate(req.user!._id, updates, { new: true, runValidators: true });
  sendSuccess(res, user);
};

/** PATCH /users/me/password — change own password after verifying the current one */
export const changePassword = async (req: AuthRequest, res: Response): Promise<void> => {
  const { oldPassword, newPassword } = req.body as { oldPassword: string; newPassword: string };

  if (!oldPassword || !newPassword) {
    sendError(res, 'oldPassword and newPassword are required', 422); return;
  }
  if (!validatePassword(newPassword)) {
    sendError(res, 'New password must be 8+ chars with uppercase, number, and symbol', 422); return;
  }

  // Re-fetch with password field since it's excluded by default (select: false)
  const user = await User.findById(req.user!._id).select('+password');
  if (!user) { sendError(res, 'User not found', 404); return; }

  // Verify the current password before allowing the change
  const match = await user.comparePassword(oldPassword);
  if (!match) { sendError(res, 'Old password is incorrect', 401); return; }

  // Assign plain text — the pre-save hook will hash it automatically
  user.password = newPassword;
  await user.save();
  sendSuccess(res, null, 200, 'Password changed successfully');
};

// ── Admin-accessible endpoints ─────────────────────────────────────────────

/** GET /users — super_admin sees all users; admin sees only active users */
export const getAllUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.user!.role === 'super_admin') {
    const users = await User.find().select('-password');
    sendSuccess(res, users);
    return;
  }
  // Project admins only need active users (to add as project members)
  const users = await User.find({ status: 'active' }).select('-password');
  sendSuccess(res, users);
};

// ── super_admin only endpoints ─────────────────────────────────────────────

/** POST /users — create any user with any role; account is immediately active */
export const createUser = async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, email, password, role } = req.body as {
    name: string; email: string; password: string; role: string;
  };

  // Validate all fields before touching the DB
  if (!validateName(name)) { sendError(res, 'Name must be at least 2 characters', 422); return; }
  if (!validateEmail(email)) { sendError(res, 'Invalid email address', 422); return; }
  if (!validatePassword(password)) {
    sendError(res, 'Password must be 8+ chars with uppercase, number, and symbol', 422); return;
  }
  const allowedRoles = ['super_admin', 'admin', 'member'];
  if (role && !allowedRoles.includes(role)) { sendError(res, 'Invalid role', 422); return; }

  const existing = await User.findOne({ email });
  if (existing) { sendError(res, 'Email already registered', 409); return; }

  const user = await User.create({
    name, email, password,
    role: role || 'member',
    status: 'active', // Admin-created users skip the approval step
  });

  // Return the user without the password hash
  const safe = await User.findById(user._id).select('-password');
  sendSuccess(res, safe, 201, 'User created successfully');
};

/** POST /users/project-member — create a member account and immediately add them to a project.
 *  Available to super_admin and the project's own admin. */
export const createProjectMember = async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, email, password, projectId } = req.body as {
    name: string; email: string; password: string; projectId: string;
  };

  if (!validateName(name)) { sendError(res, 'Name must be at least 2 characters', 422); return; }
  if (!validateEmail(email)) { sendError(res, 'Invalid email address', 422); return; }
  if (!validatePassword(password)) {
    sendError(res, 'Password must be 8+ chars with uppercase, number, and symbol', 422); return;
  }
  if (!projectId) { sendError(res, 'projectId is required', 422); return; }

  // Lazy-import to avoid circular dependency between user and project modules
  const { Project } = await import('../projects/project.model');
  const project = await Project.findById(projectId);
  if (!project) { sendError(res, 'Project not found', 404); return; }

  // Verify the caller is either super_admin or the project's own admin
  const isOwner =
    req.user!.role === 'super_admin' ||
    String(project.projectAdmin) === String(req.user!._id);
  if (!isOwner) { sendError(res, 'You are not the admin of this project', 403); return; }

  const existing = await User.findOne({ email });
  if (existing) { sendError(res, 'Email already registered', 409); return; }

  // Create the user as an active member
  const user = await User.create({ name, email, password, role: 'member', status: 'active' });

  // $addToSet prevents duplicate entries if the user is somehow already a member
  await Project.findByIdAndUpdate(projectId, { $addToSet: { members: user._id } });

  const safe = await User.findById(user._id).select('-password');
  sendSuccess(res, safe, 201, 'Member created and added to project');
};

/** PATCH /users/:id/reset-password — force-set a user's password without knowing the old one.
 *  Cannot be used to reset another super_admin's password. */
export const resetUserPassword = async (req: AuthRequest, res: Response): Promise<void> => {
  const { newPassword } = req.body as { newPassword: string };

  if (!newPassword) { sendError(res, 'newPassword is required', 422); return; }
  if (!validatePassword(newPassword)) {
    sendError(res, 'Password must be 8+ chars with uppercase, number, and symbol', 422); return;
  }

  const user = await User.findById(req.params.id).select('+password');
  if (!user) { sendError(res, 'User not found', 404); return; }

  // Safety guard: super_admins cannot reset each other's passwords
  if (user.role === 'super_admin' && String(user._id) !== String(req.user!._id)) {
    sendError(res, "Cannot reset another super admin's password", 403); return;
  }

  // Assign plain text — the pre-save hook hashes it
  user.password = newPassword;
  await user.save();
  sendSuccess(res, null, 200, `Password reset for ${user.name}`);
};

/** PATCH /users/:id/approve — activate a pending user account */
export const approveUser = async (req: AuthRequest, res: Response): Promise<void> => {
  const user = await User.findByIdAndUpdate(req.params.id, { status: 'active' }, { new: true });
  if (!user) { sendError(res, 'User not found', 404); return; }
  sendSuccess(res, user, 200, 'User approved');
};

/** PATCH /users/:id/role — promote or demote a user between 'admin' and 'member' */
export const updateUserRole = async (req: AuthRequest, res: Response): Promise<void> => {
  const { role } = req.body;
  // Only allow changing to admin or member — super_admin is set via seed only
  if (!['admin', 'member'].includes(role)) {
    sendError(res, 'Role must be admin or member', 422); return;
  }
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  if (!user) { sendError(res, 'User not found', 404); return; }
  sendSuccess(res, user, 200, `User role updated to ${role}`);
};

/** DELETE /users/:id — permanently delete a user account */
export const deleteUser = async (req: AuthRequest, res: Response): Promise<void> => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) { sendError(res, 'User not found', 404); return; }
  sendSuccess(res, null, 200, 'User deleted');
};
