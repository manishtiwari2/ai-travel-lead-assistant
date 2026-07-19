import { GoogleGenAI } from '@google/genai';

import { env } from './env.js';

/**
 * Single shared Gemini client. Configuration lives here (next to the other
 * external-resource setup like db.js); the chat service just uses this client.
 *
 * The API key is validated at call time in the service, not here, so importing
 * this module never throws just because the key is missing.
 */
export const genAI = new GoogleGenAI({ apiKey: env.geminiApiKey });
