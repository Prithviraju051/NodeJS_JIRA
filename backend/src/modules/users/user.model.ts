/**
 * modules/users/user.model.ts — Mongoose User model
 *
 * Schema fields:
 *   name     — display name, min 2 chars
 *   email    — unique, lowercased, used as login identifier
 *   password — bcrypt hash; select: false so it's never returned by default
 *   role     — super_admin | admin | member
 *   status   — pending (awaiting approval) | active (can log in)
 *
 * Pre-save hook:
 *   Automatically hashes the password with bcrypt (cost factor 12)
 *   whenever the password field is modified. This covers both initial
 *   creation and password change/reset operations.
 *
 * Instance method:
 *   comparePassword(candidate) — bcrypt comparison helper used in login
 *   and the change-password flow.
 */

import mongoose, { Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import { IUser } from '../../types';

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,       // Atlas creates a unique index on this field
      lowercase: true,    // Normalise before storing
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false,      // Never returned in query results unless explicitly requested
    },
    role: {
      type: String,
      enum: ['super_admin', 'admin', 'member'],
      default: 'member',
    },
    status: {
      type: String,
      enum: ['pending', 'active'],
      default: 'pending', // New accounts must be approved before they can log in
    },
  },
  { timestamps: true } // Adds createdAt and updatedAt fields automatically
);

// ── Pre-save hook: hash password before writing to DB ──────────────────────
userSchema.pre('save', async function (next) {
  // Only re-hash if the password field was actually changed
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12); // cost factor 12
  next();
});

// ── Instance method: compare a plain-text candidate against the stored hash ─
userSchema.methods.comparePassword = function (candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

export const User = mongoose.model<IUser>('User', userSchema);
