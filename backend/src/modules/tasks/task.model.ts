/**
 * modules/tasks/task.model.ts — Mongoose Task model
 *
 * Schema fields:
 *   title       — required task name
 *   description — optional details (defaults to empty string)
 *   status      — todo | in-progress | done (enforced transitions in controller)
 *   project     — ref to the parent Project
 *   assignedTo  — ref to the User responsible for this task (nullable)
 *   createdBy   — ref to the User who created the task
 *
 * Timestamps: createdAt and updatedAt are added automatically.
 */

import mongoose, { Schema } from 'mongoose';
import { ITask } from '../../types';

const taskSchema = new Schema<ITask>(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['todo', 'in-progress', 'done'],
      default: 'todo', // All tasks start as todo
    },
    project: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null, // Tasks can be unassigned initially
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

export const Task = mongoose.model<ITask>('Task', taskSchema);
