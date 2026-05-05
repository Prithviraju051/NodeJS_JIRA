/**
 * middleware/logger.middleware.ts — HTTP request logger
 *
 * Uses the `morgan` library in 'dev' format which prints:
 *   METHOD /path STATUS response-time ms - bytes
 *
 * Example output:
 *   POST /api/auth/login 200 12.345 ms - 148
 *
 * Applied globally in app.ts before route handlers so every request is logged.
 */

import morgan from 'morgan';

export const loggerMiddleware = morgan('dev');
