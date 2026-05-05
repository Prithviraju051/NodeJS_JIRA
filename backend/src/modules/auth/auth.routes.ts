/**
 * modules/auth/auth.routes.ts — Public authentication routes
 *
 * These routes do NOT require a JWT (no authenticate middleware).
 *
 * POST /api/auth/signup  — register a new member account
 * POST /api/auth/login   — authenticate and receive a JWT
 *
 * Both routes run through the validate() middleware to check the
 * request body before reaching the controller.
 */

import { Router } from 'express';
import { signup, login } from './auth.controller';
import { validate } from '../../middleware/validate.middleware';
import { signupValidator, loginValidator } from './auth.validator';

const router = Router();

router.post('/signup', validate(signupValidator), signup);
router.post('/login', validate(loginValidator), login);

export default router;
