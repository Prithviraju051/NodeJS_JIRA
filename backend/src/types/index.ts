/**
 * types/index.ts — Shared TypeScript types and interfaces
 *
 * Centralises all domain types used across models, controllers, and middleware.
 * Import from here instead of defining types inline in individual files.
 */

import { Request } from 'express';
import { Document } from 'mongoose';

// ── Role & status enums ────────────────────────────────────────────────────

/** Three-tier role hierarchy:
 *  super_admin → full system access
 *  admin       → project-scoped management
 *  member      → read + task updates within assigned projects */
export type UserRole = 'super_admin' | 'admin' | 'member';

/** pending = awaiting super_admin approval; active = can log in */
export type UserStatus = 'pending' | 'active';

/** Linear task lifecycle — transitions enforced in validation utils */
export type TaskStatus = 'todo' | 'in-progress' | 'done';

// ── Mongoose document interfaces ───────────────────────────────────────────

/** User document shape stored in MongoDB */
export interface IUser extends Document {
  name: string;
  email: string;
  password: string;       // bcrypt hash; select: false — not returned by default
  role: UserRole;
  status: UserStatus;
  /** Instance method added by user.model.ts pre-save hook */
  comparePassword(candidate: string): Promise<boolean>;
}

/** Project document — links a creator, an optional project admin, and members */
export interface IProject extends Document {
  name: string;
  description: string;
  createdBy: IUser['_id'];
  projectAdmin: IUser['_id'] | null; // null until super_admin assigns one
  members: IUser['_id'][];
}

/** Task document — belongs to a project, optionally assigned to a user */
export interface ITask extends Document {
  title: string;
  description: string;
  status: TaskStatus;
  project: IProject['_id'];
  assignedTo: IUser['_id'];
  createdBy: IUser['_id'];
}

// ── Extended Express request ───────────────────────────────────────────────

/** Extends Express Request with the authenticated user attached by auth.middleware */
export interface AuthRequest extends Request {
  user?: IUser;
}
