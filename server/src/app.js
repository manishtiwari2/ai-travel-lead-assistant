import express from 'express';
import cors from 'cors';

import { env } from './config/env.js';
import { requestLogger } from './middleware/requestLogger.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import routes from './routes/index.js';

/**
 * Builds and configures the Express application.
 *
 * Order matters: global middleware first, then routes, then the 404 and error
 * handlers last so they catch anything that falls through.
 */
const app = express();

// --- Global middleware ---
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json());
app.use(requestLogger);

// --- Routes ---
// Everything is namespaced under /api.
app.use('/api', routes);

// --- Fallbacks (must come after routes) ---
app.use(notFound);
app.use(errorHandler);

export default app;
