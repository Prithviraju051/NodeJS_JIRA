/**
 * utils/response.ts — Standardised API response helpers
 *
 * All API responses follow the same envelope shape:
 *   { success: boolean, message: string, data: unknown }
 *
 * Using these helpers keeps response format consistent across all controllers.
 */

import { Response } from 'express';

/** Send a successful JSON response.
 *  @param data       The payload to return (can be null for delete/update confirmations)
 *  @param statusCode HTTP status code (default 200)
 *  @param message    Human-readable success message (default 'Success') */
export const sendSuccess = (res: Response, data: unknown, statusCode = 200, message = 'Success') =>
  res.status(statusCode).json({ success: true, message, data });

/** Send an error JSON response.
 *  @param message    Human-readable error description
 *  @param statusCode HTTP status code (default 400) */
export const sendError = (res: Response, message: string, statusCode = 400) =>
  res.status(statusCode).json({ success: false, message });
