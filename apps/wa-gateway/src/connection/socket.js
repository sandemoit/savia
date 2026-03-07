/**
 * @family-ai/wa-gateway — Socket Connection
 * Baileys WebSocket + QR + auto-reconnect.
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

// Versi WA Web yang diketahui stabil (update kalau masih 405)
const FALLBACK_VERSION = [2, 3000, 1033893291];

async function connectToWhatsApp(onMessage) {
  const { state, saveCreds } = await getAuthState();

  // Fetch versi terbaru, fallback ke hardcoded kalau gagal
  let version;
  try {
    const result = await fetchLatestBaileysVersion();
    version = result.version;
    console.log(`📡 WA Web version (fetched): ${version.join('.')}`);
  } catch (err) {
    version = FALLBACK_VERSION;
    console.log(`⚠️ Fetch gagal, pakai fallback: ${version.join('.')}`);
  }

  sock = makeWASocket({
    version,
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

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('\n📱 Scan QR code di bawah ini pakai WhatsApp:');
      console.log('   (WhatsApp → Perangkat Tertaut → Tautkan Perangkat)\n');
      qrcode.generate(qr, { small: true });
      console.log('');
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

      console.log(`⚠️ Koneksi terputus. Status: ${statusCode}`);

      if (statusCode === 405) {
        console.log('💡 Error 405 = WA Web version rejected.');
        console.log('   Coba update FALLBACK_VERSION di socket.js');
      }

      if (shouldReconnect && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
        reconnectAttempts++;
        const delay = Math.min(3000 * reconnectAttempts, 30000);
        console.log(`🔄 Reconnect ke-${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS} dalam ${delay / 1000}s...`);
        setTimeout(() => connectToWhatsApp(onMessage), delay);
      } else if (!shouldReconnect) {
        console.log('❌ Logged out. Hapus auth_state/ lalu restart.');
      } else {
        console.log(`❌ Gagal reconnect ${MAX_RECONNECT_ATTEMPTS}x. Restart manual.`);
      }
    }

    if (connection === 'open') {
      reconnectAttempts = 0;
      console.log(`\n✅ ${config.BOT_NAME} terhubung ke WhatsApp!`);
      console.log(`📞 JID: ${sock.user?.id}`);
      console.log(`👤 Nama: ${sock.user?.name || config.BOT_NAME}\n`);
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;
      if (msg.key.remoteJid === 'status@broadcast') continue;
      try {
        await onMessage(msg);
      } catch (err) {
        console.error('❌ Error pesan:', err.message);
      }
    }
  });

  return sock;
}

function getSocket() {
  return sock;
}

module.exports = { connectToWhatsApp, getSocket };
