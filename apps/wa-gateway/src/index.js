/**
 * @family-ai/wa-gateway — Entry Point
 * SAVIA WhatsApp Gateway: Baileys connector + message queue.
 *
 * Flow: WA → Baileys → Normalize → Redis Queue → (api-core processes)
 *                                                    ↓
 *       WA ← Sender Worker ← Redis Queue ← (api-core responds)
 */
const config = require('./config');
const { connectToWhatsApp, getSocket } = require('./connection/socket');
const { handleIncomingMessage } = require('./listeners/message-handler');
const { startSenderWorker } = require('./sender/send-queue');

async function main() {
  console.log('');
  console.log('╔══════════════════════════════════════╗');
  console.log(`║   🤖 ${config.BOT_NAME} — WA Gateway          ║`);
  console.log('╠══════════════════════════════════════╣');
  console.log(`║   Redis: ${config.REDIS_HOST}:${config.REDIS_PORT}            ║`);
  console.log('╚══════════════════════════════════════╝');
  console.log('');

  // Start sender worker (outgoing messages)
  startSenderWorker();

  // Connect ke WhatsApp
  // Pakai getSocket() supaya selalu dapat socket terbaru (setelah reconnect)
  await connectToWhatsApp(async (msg) => {
    const currentSock = getSocket();
    const botJid = currentSock?.user?.id;
    const botLid = currentSock?.user?.lid;
    await handleIncomingMessage(msg, botJid, botLid);
  });

  // ========================================
  // Graceful shutdown
  // ========================================
  const shutdown = async (signal) => {
    console.log(`\n🛑 ${signal} received. Shutting down ${config.BOT_NAME}...`);
    try {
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
