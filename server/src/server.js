import app from './app.js';
import { env } from './config/env.js';

/**
 * Entry point. Starts the HTTP server.
 *
 * app.js only builds the Express app; starting the server lives here so the
 * app can be imported (e.g. for tests) without opening a port.
 */
app.listen(env.port, () => {
  console.log(`Server running in ${env.nodeEnv} mode on http://localhost:${env.port}`);
});
