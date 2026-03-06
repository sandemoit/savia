/**
 * @family-ai/api-core — Entry Point
 * SAVIA API Core: message processor + AI engine.
 *
 * Consume incoming-messages → process → generate AI response → push outgoing-messages
 */
const config = require('./config');
const { startMessageWorker } = require('./workers/message-worker');
const { initGemini } = require('@family-ai/ai-provider');

async function main() {
  console.log('');
  console.log('╔══════════════════════════════════════╗');
  console.log(`║   🧠 ${config.BOT_NAME} — API Core             ║`);
  console.log('╠══════════════════════════════════════╣');
  console.log(`║   Model: ${config.GEMINI_MODEL}       ║`);
  console.log(`║   Redis: ${config.REDIS_HOST}:${config.REDIS_PORT}            ║`);
  console.log('╚══════════════════════════════════════╝');
  console.log('');

  // Initialize Gemini
  try {
    initGemini();
  } catch (err) {
    console.error(err.message);
    console.error('💡 Pastikan GEMINI_API_KEY sudah diset di .env');
    process.exit(1);
  }

  // Start message worker
  startMessageWorker();

  console.log(`✅ ${config.BOT_NAME} API Core running — waiting for messages...\n`);

  // ========================================
  // Graceful shutdown
  // ========================================
  const shutdown = async (signal) => {
    console.log(`\n🛑 ${signal} received. Shutting down ${config.BOT_NAME} API Core...`);
    try {
      const { prisma } = require('@family-ai/database');
      await prisma.$disconnect();
      const { closeConnection } = require('@family-ai/queue');
      await closeConnection();
    } catch (e) {
      // ignore
    }
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('💥 Fatal error:', err);
  process.exit(1);
});
