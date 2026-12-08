import env from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { startBackgroundWorkers, stopBackgroundWorkers } from './jobs/notificationWorker.js';
import { ensureCorePropertyStructure } from './utils/initDatabase.js';
import app from './app.js';

const startServer = async () => {
  await connectDatabase(env.MONGODB_URI);
  await ensureCorePropertyStructure();

  const server = app.listen(env.PORT, () => {
    console.log(
      `[Aadhi Aanandha Palace API] Listening on port ${env.PORT} (${env.NODE_ENV})`
    );
  });

  startBackgroundWorkers(60_000);

  const shutdown = async (signal) => {
    console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
    stopBackgroundWorkers();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer().catch((err) => {
  console.error('[Server] Startup failure:', err);
  process.exit(1);
});
