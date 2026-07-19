import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';

/**
 * Entry point. Connects to the database, then starts the HTTP server.
 *
 * app.js only builds the Express app; starting the server lives here so the
 * app can be imported (e.g. for tests) without opening a port.
 *
 * If the database is unreachable we do NOT start the server — an API that
 * can't read or write leads is worse than a clear, early failure. We log the
 * reason and exit with a non-zero code so the process manager notices.
 */
async function start() {
  try {
    await connectDatabase();
  } catch (error) {
    console.error('Failed to connect to the database. Server not started.');
    console.error(error.message);
    process.exit(1);
  }

  app.listen(env.port, () => {
    console.log(`Server running in ${env.nodeEnv} mode on http://localhost:${env.port}`);
  });
}

start();
