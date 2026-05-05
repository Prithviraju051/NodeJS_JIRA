/**
 * modules/projects/project.model.ts — Mongoose Project model
 *
 * Schema fields:
 *   name         — required project name
 *   description  — optional description (defaults to empty string)
 *   createdBy    — ref to the super_admin who created the project
 *   projectAdmin — ref to the user designated as admin for this project (nullable)
 *                  Set by super_admin via PATCH /projects/:id/admin
 *   members      — array of user refs; includes projectAdmin + all assigned members
 *
 * Timestamps: createdAt and updatedAt are added automatically.
 */

import mongoose, { Schema } from 'mongoose';
import { IProject } from '../../types';

const projectSchema = new Schema<IProject>(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    projectAdmin: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null, // Can be assigned later via setProjectAdmin
    },
    members: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  { timestamps: true }
);

export const Project = mongoose.model<IProject>('Project', projectSchema);
