/**
 * utils/jwt.ts — JSON Web Token helpers
 *
 * signToken  — creates a signed JWT containing the user's id and role.
 *              Expiry is read from JWT_EXPIRES_IN env var (default 7d).
 *
 * verifyToken — verifies and decodes a JWT string.
 *               Throws JsonWebTokenError if the token is invalid or expired.
 */

import jwt, { SignOptions } from 'jsonwebtoken';
import { IUser } from '../types';

/** Sign a JWT for the given user. Payload includes id and role. */
export const signToken = (user: IUser): string => {
  const options: SignOptions = {
    // Cast needed because process.env returns string | undefined,
    // but SignOptions['expiresIn'] expects StringValue | number | undefined
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as SignOptions['expiresIn'],
  };
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET as string,
    options
  );
};

/** Verify a JWT string and return the decoded payload. */
export const verifyToken = (token: string): jwt.JwtPayload =>
  jwt.verify(token, process.env.JWT_SECRET as string) as jwt.JwtPayload;
