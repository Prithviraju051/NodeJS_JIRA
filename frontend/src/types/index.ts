/**
 * types/index.ts — Frontend TypeScript type definitions
 *
 * Mirrors the backend domain types for use in React components,
 * API service calls, and context. Keep in sync with backend/src/types/index.ts.
 */

/** Three-tier role hierarchy used throughout the app */
export type UserRole = 'super_admin' | 'admin' | 'member';

/** Account lifecycle status */
export type UserStatus = 'pending' | 'active';

/** Linear task lifecycle — transitions enforced by the backend */
export type TaskStatus = 'todo' | 'in-progress' | 'done';

/** User object returned by the API (password is never included) */
export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

/** Project object with populated references */
export interface Project {
  _id: string;
  name: string;
  description: string;
  createdBy: User;
  projectAdmin: User | null; // null if no admin has been assigned yet
  members: User[];
}

/** Task object with populated references */
export interface Task {
  _id: string;
  title: string;
  description: string;
  status: TaskStatus;
  project: { _id: string; name: string }; // partially populated
  assignedTo: User | null;
  createdBy: User;
}
