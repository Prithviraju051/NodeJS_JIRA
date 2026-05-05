/**
 * middleware/validate.middleware.ts — Request body validation middleware factory
 *
 * validate(validatorFn) wraps a plain validator function into Express middleware.
 *
 * The validator function receives req.body and returns:
 *   - null    → body is valid, call next()
 *   - string  → error message, respond with 422 Unprocessable Entity
 *
 * This keeps validation logic out of controllers and makes it easy to
 * compose multiple validators or reuse them across routes.
 *
 * Usage:
 *   router.post('/signup', validate(signupValidator), signupController)
 */

import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response';

/** A validator function receives the request body and returns an error string or null */
type ValidatorFn = (body: Record<string, unknown>) => string | null;

/** Returns Express middleware that runs the given validator before the route handler */
export const validate = (validator: ValidatorFn) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const error = validator(req.body as Record<string, unknown>);
    if (error) {
      sendError(res, error, 422); // 422 = Unprocessable Entity (validation failure)
      return;
    }
    next();
  };
