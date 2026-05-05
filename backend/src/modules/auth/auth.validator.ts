/**
 * modules/auth/auth.validator.ts — Validation rules for auth endpoints
 *
 * These functions are passed to the validate() middleware factory.
 * They receive req.body and return an error string or null.
 *
 * signupValidator — checks name, email, and password strength
 * loginValidator  — checks email format and password presence
 */

import { validateEmail, validatePassword, validateName } from '../../utils/validation';

/** Validates the signup request body */
export const signupValidator = (body: Record<string, unknown>): string | null => {
  const { name, email, password } = body as { name: string; email: string; password: string };
  if (!validateName(name)) return 'Name must be at least 2 characters';
  if (!validateEmail(email)) return 'Invalid email address';
  if (!validatePassword(password))
    return 'Password must be 8+ chars with uppercase, number, and symbol';
  return null; // all checks passed
};

/** Validates the login request body */
export const loginValidator = (body: Record<string, unknown>): string | null => {
  const { email, password } = body as { email: string; password: string };
  if (!validateEmail(email)) return 'Invalid email address';
  if (!password) return 'Password is required';
  return null;
};
