/**
 * utils/validation.ts — Reusable input validation helpers
 *
 * Uses the `validator` library for email and password checks.
 * These functions are used in:
 *   - auth.validator.ts  (signup / login request bodies)
 *   - user.controller.ts (admin user creation, password change)
 *   - task.validator.ts  (task creation / status update)
 *
 * taskStatusTransition defines the allowed one-way status flow:
 *   todo → in-progress → done  (no skipping, no going back)
 */

import isEmail from 'validator/lib/isEmail';
import isStrongPassword from 'validator/lib/isStrongPassword';

/** Returns true if the string is a valid email address */
export const validateEmail = (email: string): boolean => isEmail(email);

/** Returns true if the password meets strength requirements:
 *  min 8 chars, at least 1 uppercase, 1 number, 1 symbol */
export const validatePassword = (password: string): boolean =>
  isStrongPassword(password, { minLength: 8, minNumbers: 1, minSymbols: 1, minUppercase: 1 });

/** Returns true if the name is a non-empty string of at least 2 characters */
export const validateName = (name: string): boolean =>
  typeof name === 'string' && name.trim().length >= 2;

/** Returns true if the status string is one of the valid task statuses */
export const validateTaskStatus = (status: string): boolean =>
  ['todo', 'in-progress', 'done'].includes(status);

/** Defines which status transitions are allowed.
 *  A task can only move forward — no skipping or reversing. */
export const taskStatusTransition: Record<string, string[]> = {
  todo: ['in-progress'],
  'in-progress': ['done'],
  done: [],             // terminal state — no further transitions
};

/** Returns true if transitioning from `from` to `to` is a valid step */
export const isValidStatusTransition = (from: string, to: string): boolean =>
  taskStatusTransition[from]?.includes(to) ?? false;
