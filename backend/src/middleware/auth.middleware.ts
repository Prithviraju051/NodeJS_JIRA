/**
 * middleware/auth.middleware.ts — JWT authentication middleware
 *
 * Runs on every protected route. Performs three checks:
 *  1. Authorization header exists and starts with "Bearer "
 *  2. Token is valid and not expired (verifyToken throws if not)
 *  3. The user referenced by the token exists and has status "active"
 *
 * On success, attaches the full user document to req.user so downstream
 * controllers and role middleware can access it without another DB query.
 */

import { Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { User } from '../modules/users/user.model';
import { AuthRequest } from '../types';
import { sendError } from '../utils/response';

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  // 1. Extract token from Authorization header
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    sendError(res, 'No token provided', 401);
    return;
  }

  // 2. Verify the JWT — throws if invalid or expired
  const token = authHeader.split(' ')[1];
  const decoded = verifyToken(token);

  // 3. Load the user from DB (include password for comparePassword calls downstream)
  const user = await User.findById(decoded.id).select('+password');
  if (!user) {
    sendError(res, 'User not found', 401);
    return;
  }

  // 4. Block pending users — they must be approved by super_admin first
  if (user.status !== 'active') {
    sendError(res, 'Account not active. Awaiting admin approval.', 403);
    return;
  }

  // Attach user to request for use in controllers and role middleware
  req.user = user;
  next();
};
