/**
 * @family-ai/wa-gateway — Socket Connection
 * Baileys WebSocket management + auto-reconnect.
 *
 * QR code di-handle manual pakai qrcode-terminal
 * karena printQRInTerminal sudah deprecated di Baileys v6.7+
 */
const {
  default: makeWASocket,
  DisconnectReason,
  makeCacheableSignalKeyStore,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const pino = require('pino');
const { getAuthState } = require('./auth-state');
const config = require('../config');

const logger = pino({ level: 'silent' });
let sock = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 10;

/**
 * Connect ke WhatsApp via Baileys.
 * QR code akan muncul di terminal — scan pakai HP.
 * Auto-reconnect jika terputus (max 10x).
 *
 * @param {Function} onMessage - Callback saat ada pesan masuk
 * @returns {Promise<WASocket>}
 */
async function connectToWhatsApp(onMessage) {
  const { state, saveCreds } = await getAuthState();

  // Fetch versi WA Web terbaru agar tidak kena error 405
  let version;
  try {
    const result = await fetchLatestBaileysVersion();
    version = result.version;
    console.log(`📡 WA Web version: ${version.join('.')}`);
  } catch (err) {
    // Fallback ke versi yang diketahui stabil
    version = [2, 3000, 1017531287];
    console.log(`⚠️ Gagal fetch WA version, pakai fallback: ${version.join('.')}`);
  }

  sock = makeWASocket({
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger),
    },
    logger,
    browser: ['Ubuntu', 'Chrome', '120.0.0'],
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 30000,
    generateHighQualityLinkPreview: false,
  });

  // ========================================
  // Auto-save credentials
  // ========================================
  sock.ev.on('creds.update', saveCreds);

  // ========================================
  // Connection handling + QR code + reconnect
  // ========================================
  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    // QR code muncul — render di terminal
    if (qr) {
      console.log('\n📱 Scan QR code di bawah ini pakai WhatsApp:');
      console.log('   (WhatsApp → Perangkat Tertaut → Tautkan Perangkat)\n');
      qrcode.generate(qr, { small: true });
      console.log('');
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

      console.log(`⚠️ Koneksi terputus. Status code: ${statusCode}`);

      if (shouldReconnect && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
        reconnectAttempts++;
        const delay = Math.min(3000 * reconnectAttempts, 30000);
        console.log(
          `🔄 Reconnect ke-${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS} dalam ${delay / 1000} detik...`
        );
        setTimeout(() => connectToWhatsApp(onMessage), delay);
      } else if (!shouldReconnect) {
        console.log('❌ Logged out dari WhatsApp. Hapus folder auth_state/ lalu restart untuk scan QR ulang.');
      } else {
        console.log(`❌ Gagal reconnect setelah ${MAX_RECONNECT_ATTEMPTS} percobaan. Restart service manual.`);
      }
    }

    if (connection === 'open') {
      reconnectAttempts = 0;
      console.log(`\n✅ ${config.BOT_NAME} berhasil terhubung ke WhatsApp!`);
      console.log(`📞 Bot JID: ${sock.user?.id}`);
      console.log(`👤 Nama Bot: ${sock.user?.name || config.BOT_NAME}\n`);
    }
  });

  // ========================================
  // Message listener
  // ========================================
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;
      if (msg.key.remoteJid === 'status@broadcast') continue;

      try {
        await onMessage(msg);
      } catch (err) {
        console.error('❌ Error memproses pesan:', err.message);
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
