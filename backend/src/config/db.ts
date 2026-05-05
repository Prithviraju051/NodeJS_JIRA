/**
 * db.ts — MongoDB Atlas connection helper
 *
 * Reads MONGO_URI from environment, attaches connection lifecycle listeners,
 * and connects with Atlas-recommended timeout settings.
 *
 * Call connectDB() once at app startup (see app.ts).
 */

import mongoose from 'mongoose';

export const connectDB = async (): Promise<void> => {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is not defined in environment variables');

  // Log connection lifecycle events for easier debugging
  mongoose.connection.on('connected', () => console.log('✅ MongoDB Atlas connected'));
  mongoose.connection.on('error', (err) => console.error('❌ MongoDB error:', err));
  mongoose.connection.on('disconnected', () => console.warn('⚠️  MongoDB disconnected'));

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,  // Fail fast if Atlas is unreachable
    socketTimeoutMS: 45000,          // Close idle sockets after 45 s
  });
};
