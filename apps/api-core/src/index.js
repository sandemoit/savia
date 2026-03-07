/**
 * @family-ai/api-core - Entry Point
 * Runs message worker and admin REST API server.
 */
const config = require('./config');
const { createApiServer } = require('./api');
const { startMessageWorker } = require('./workers/message-worker');
const { initGemini } = require('@family-ai/ai-provider');

async function main() {
  let worker;
  let httpServer;

  try {
    initGemini();
  } catch (err) {
    console.error(err.message);
    console.error('Set GEMINI_API_KEY in .env first.');
    process.exit(1);
  }

  const app = createApiServer();
  httpServer = app.listen(config.API_PORT, () => {
    console.log(`API server listening on http://localhost:${config.API_PORT}`);
  });

  worker = startMessageWorker();
  console.log(`${config.BOT_NAME} API Core running and waiting for messages...`);

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down ${config.BOT_NAME} API Core...`);
    try {
      if (httpServer) {
        await new Promise((resolve) => httpServer.close(resolve));
      }
      if (worker) {
        await worker.close();
      }
      const { prisma } = require('@family-ai/database');
      await prisma.$disconnect();
      const { closeConnection } = require('@family-ai/queue');
      await closeConnection();
    } catch (error) {
      console.error('Shutdown error:', error.message);
    }
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
