import dotenv from 'dotenv';

// Load variables from `.env` into process.env once, at import time.
// `quiet` suppresses dotenv's startup tip line so our logs stay clean.
dotenv.config({ quiet: true });

/**
 * Central place to read environment variables so the rest of the code never
 * touches process.env directly. This keeps config lookups consistent and makes
 * it obvious which variables the app expects.
 */
export const env = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI,
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
};
