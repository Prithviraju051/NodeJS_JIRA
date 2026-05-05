/**
 * app.ts — Express application entry point
 *
 * Bootstraps the server:
 *  1. Loads environment variables via dotenv
 *  2. Applies global middleware (CORS, JSON body parser, HTTP logger)
 *  3. Mounts all API route modules under /api
 *  4. Attaches the global error handler (must be last middleware)
 *  5. Connects to MongoDB Atlas, then starts listening on PORT
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db';
import { loggerMiddleware } from './middleware/logger.middleware';
import { errorHandler } from './middleware/error.middleware';

import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/users/user.routes';
import projectRoutes from './modules/projects/project.routes';
import taskRoutes from './modules/tasks/task.routes';

const app = express();

// ── Global middleware ──────────────────────────────────────────────────────
app.use(cors());              // Allow cross-origin requests (frontend dev server)
app.use(express.json());      // Parse incoming JSON request bodies
app.use(loggerMiddleware);    // Log every HTTP request to the console

// ── API routes ─────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);       // POST /api/auth/signup, /api/auth/login
app.use('/api/users', userRoutes);      // User profile, admin user management
app.use('/api/projects', projectRoutes); // Project CRUD + member management
app.use('/api/tasks', taskRoutes);      // Task CRUD + status transitions

// ── Global error handler (must be registered after all routes) ─────────────
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Connect to Atlas first, then start the HTTP server
connectDB()
  .then(() => app.listen(PORT, () => console.log(`Server running on port ${PORT}`)))
  .catch((err) => { console.error(err); process.exit(1); });
