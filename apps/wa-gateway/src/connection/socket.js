/**
 * @family-ai/wa-gateway — Socket Connection
 * Baileys WebSocket management + auto-reconnect.
 */
const {
  default: makeWASocket,
  DisconnectReason,
  makeCacheableSignalKeyStore,
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const { getAuthState } = require('./auth-state');
const config = require('../config');

const logger = pino({ level: 'silent' });
let sock = null;

/**
 * Connect ke WhatsApp via Baileys.
 * Auto-reconnect jika terputus (kecuali logged out).
 *
 * @param {Function} onMessage - Callback saat ada pesan masuk: async (msg) => {}
 * @returns {Promise<WASocket>}
 */
async function connectToWhatsApp(onMessage) {
  const { state, saveCreds } = await getAuthState();

  sock = makeWASocket({
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger),
    },
    logger,
    printQRInTerminal: true,
    browser: [config.BOT_NAME, 'Chrome', '22.0'],
    generateHighQualityLinkPreview: false,
  });

  // ========================================
  // Auto-save credentials
  // ========================================
  sock.ev.on('creds.update', saveCreds);

  // ========================================
  // Connection handling + auto-reconnect
  // ========================================
  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('\n📱 Scan QR code di atas untuk login WhatsApp\n');
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

      console.log(
        `⚠️ Connection closed. Status: ${statusCode}.`,
        shouldReconnect ? 'Reconnecting...' : 'Logged out — scan QR ulang.'
      );

      if (shouldReconnect) {
        // Reconnect dengan delay (backoff)
        const delay = 3000;
        console.log(`🔄 Reconnecting in ${delay / 1000}s...`);
        setTimeout(() => connectToWhatsApp(onMessage), delay);
      }
    }

    if (connection === 'open') {
      console.log(`\n✅ ${config.BOT_NAME} connected to WhatsApp!`);
      console.log(`📞 Bot JID: ${sock.user?.id}`);
      console.log(`👤 Bot Name: ${sock.user?.name || config.BOT_NAME}\n`);
    }
  });

  // ========================================
  // Message listener
  // ========================================
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      // Skip pesan dari bot sendiri dan pesan kosong
      if (!msg.message || msg.key.fromMe) continue;

      // Skip status broadcasts
      if (msg.key.remoteJid === 'status@broadcast') continue;

      try {
        await onMessage(msg);
      } catch (err) {
        console.error('❌ Error handling message:', err.message);
      }
    }
  });

  return sock;
}

/**
 * Get active socket instance.
 * @returns {WASocket|null}
 */
function getSocket() {
  return sock;
}

module.exports = { connectToWhatsApp, getSocket };
