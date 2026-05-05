/**
 * middleware/error.middleware.ts — Global Express error handler
 *
 * Catches any error passed to next(err) from route handlers or middleware.
 * Must be registered LAST in app.ts (after all routes) for Express to
 * recognise it as an error-handling middleware (4-argument signature).
 *
 * Responds with a consistent JSON envelope:
 *   { success: false, message: "..." }
 *
 * Falls back to 500 Internal Server Error if no statusCode is set on the error.
 */

import { Request, Response, NextFunction } from 'express';

/** Extends the standard Error with an optional HTTP status code */
interface AppError extends Error {
  statusCode?: number;
}

export const errorHandler = (err: AppError, _req: Request, res: Response, _next: NextFunction): void => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  // Log to server console for debugging (replace with a logger in production)
  console.error(`[ERROR] ${statusCode} - ${message}`);

  res.status(statusCode).json({ success: false, message });
};
