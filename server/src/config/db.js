import mongoose from 'mongoose';

import { env } from './env.js';

/**
 * Opens the MongoDB connection using Mongoose.
 *
 * Throws if the URI is missing or the initial connection fails. The caller
 * (server.js) decides what to do with that failure — here we only connect and
 * report. Errors that happen *after* a successful connect are logged via the
 * connection event listeners below so they never pass silently.
 */
export async function connectDatabase() {
  if (!env.mongoUri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env and set it.');
  }

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  await mongoose.connect(env.mongoUri, {
    // Fail fast (5s) instead of hanging the default 30s when the DB is down.
    serverSelectionTimeoutMS: 5000,
  });

  console.log('MongoDB connected');
}
