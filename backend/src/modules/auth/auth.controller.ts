/**
 * modules/auth/auth.controller.ts — Authentication handlers
 *
 * signup — Creates a new user account with role 'member' and status 'pending'.
 *          The account must be approved by a super_admin before the user can log in.
 *          Public signup cannot self-assign super_admin or admin roles.
 *
 * login  — Verifies credentials and returns a signed JWT on success.
 *          Rejects users whose status is still 'pending'.
 */

import { Request, Response } from 'express';
import { User } from '../users/user.model';
import { signToken } from '../../utils/jwt';
import { sendSuccess, sendError } from '../../utils/response';

/** POST /api/auth/signup */
export const signup = async (req: Request, res: Response): Promise<void> => {
  const { name, email, password } = req.body;

  // Prevent duplicate accounts
  const existing = await User.findOne({ email });
  if (existing) {
    sendError(res, 'Email already registered', 409);
    return;
  }

  // Public signup always creates a member with pending status.
  // super_admin accounts are created only via the seed script.
  const user = await User.create({ name, email, password, role: 'member' });

  sendSuccess(
    res,
    { id: user._id, name: user.name, email: user.email, status: user.status },
    201,
    'Signup successful. Awaiting admin approval.'
  );
};

/** POST /api/auth/login */
export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  // Fetch user with password field (excluded by default via select: false)
  const user = await User.findOne({ email }).select('+password');

  // Use a generic message to avoid leaking whether the email exists
  if (!user || !(await user.comparePassword(password))) {
    sendError(res, 'Invalid credentials', 401);
    return;
  }

  // Block login for users who haven't been approved yet
  if (user.status !== 'active') {
    sendError(res, 'Account pending approval', 403);
    return;
  }

  // Issue a JWT and return it along with the user's role
  const token = signToken(user);
  sendSuccess(res, { token, role: user.role });
};
