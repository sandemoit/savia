---
description: Setup WA Gateway dengan Baileys — listener, queue, sender, reconnect flow
---

# Family AI — Event Flow Baileys Workflow

## Prasyarat
- Node.js >= 20 LTS
- Redis running (untuk BullMQ queue)
- Monorepo sudah ter-setup (`apps/wa-gateway/` ada)

---

## Step 1 — Init WA Gateway Service

```bash
cd apps/wa-gateway
npm init -y
npm install @whiskeysockets/baileys pino bullmq ioredis dotenv
npm install -D nodemon
```

Tambah script di `package.json`:
```json
{
  "scripts": {
    "dev": "nodemon src/index.js",
    "start": "node src/index.js"
  }
}
```

---

## Step 2 — Struktur Folder

```
apps/wa-gateway/
├── src/
│   ├── connection/
│   │   ├── socket.js          # Baileys socket + auto-reconnect
│   │   └── auth-state.js      # Session persistence
│   ├── listeners/
│   │   └── message-handler.js # Handle incoming messages
│   ├── parser/
│   │   └── normalizer.js      # Normalize WA message format
│   ├── sender/
│   │   └── send-queue.js      # Outgoing queue + anti-flood
│   ├── queue/
│   │   └── redis.js           # Redis connection + BullMQ setup
│   ├── config.js              # Environment config
│   └── index.js               # Entry point
├── Dockerfile
├── package.json
└── .env.example
```

---

## Step 3 — Implementasi Connection

### `src/config.js`
```javascript
require('dotenv').config();

module.exports = {
  REDIS_HOST: process.env.REDIS_HOST || 'localhost',
  REDIS_PORT: process.env.REDIS_PORT || 6379,
  BOT_NAME: process.env.BOT_NAME || 'assistant',
  AUTH_DIR: process.env.AUTH_DIR || './auth_state',
  LOG_LEVEL: process.env.LOG_LEVEL || 'info'
};
```

### `src/connection/auth-state.js`
```javascript
const { useMultiFileAuthState } = require('@whiskeysockets/baileys');
const config = require('../config');

async function getAuthState() {
  return await useMultiFileAuthState(config.AUTH_DIR);
}

module.exports = { getAuthState };
```

### `src/connection/socket.js`
```javascript
const { default: makeWASocket, DisconnectReason } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const pino = require('pino');
const { getAuthState } = require('./auth-state');

let sock = null;

async function connectToWhatsApp(onMessage) {
  const { state, saveCreds } = await getAuthState();

  sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: true
  });

  // Auto-save credentials
  sock.ev.on('creds.update', saveCreds);

  // Connection handling + auto-reconnect
  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === 'close') {
      const reason = new Boom(lastDisconnect?.error)?.output?.statusCode;

      if (reason !== DisconnectReason.loggedOut) {
        console.log('🔄 Reconnecting...');
        setTimeout(() => connectToWhatsApp(onMessage), 3000);
      } else {
        console.log('❌ Logged out. Scan QR ulang.');
      }
    }

    if (connection === 'open') {
      console.log('✅ WhatsApp connected!');
    }
  });

  // Message listener
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;
      await onMessage(msg);
    }
  });

  return sock;
}

function getSocket() {
  return sock;
}

module.exports = { connectToWhatsApp, getSocket };
```

---

## Step 4 — Implementasi Parser

### `src/parser/normalizer.js`
```javascript
const config = require('../config');

function extractMessageText(msg) {
  const messageType = Object.keys(msg.message || {})[0];
  switch (messageType) {
    case 'conversation':
      return msg.message.conversation;
    case 'extendedTextMessage':
      return msg.message.extendedTextMessage?.text;
    case 'imageMessage':
      return msg.message.imageMessage?.caption || '[image]';
    default:
      return null;
  }
}

function extractQuotedMessage(msg) {
  const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (!quoted) return null;
  return quoted.conversation || quoted.extendedTextMessage?.text || null;
}

function detectMention(msg) {
  const text = extractMessageText(msg) || '';
  const botName = config.BOT_NAME.toLowerCase();

  // Check @mention in text
  if (text.toLowerCase().includes(`@${botName}`)) return true;

  // Check mentioned JIDs
  const mentions = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  // Bot JID check bisa ditambahkan di sini

  return false;
}

function detectReplyToBot(msg, botJid) {
  const quotedParticipant = msg.message?.extendedTextMessage?.contextInfo?.participant;
  return quotedParticipant === botJid;
}

function normalizeMessage(msg, botJid) {
  const text = extractMessageText(msg);
  if (!text) return null;

  return {
    id: msg.key.id,
    jid: msg.key.remoteJid,
    sender: msg.key.participant || msg.key.remoteJid,
    senderName: msg.pushName || 'Unknown',
    text,
    quotedMessage: extractQuotedMessage(msg),
    isMentioned: detectMention(msg),
    isReplyToBot: detectReplyToBot(msg, botJid),
    isGroup: msg.key.remoteJid?.endsWith('@g.us'),
    timestamp: new Date(msg.messageTimestamp * 1000).toISOString()
  };
}

module.exports = { normalizeMessage };
```

---

## Step 5 — Implementasi Queue

### `src/queue/redis.js`
```javascript
const { Queue } = require('bullmq');
const IORedis = require('ioredis');
const config = require('../config');

const connection = new IORedis({
  host: config.REDIS_HOST,
  port: config.REDIS_PORT,
  maxRetriesPerRequest: null
});

const incomingQueue = new Queue('incoming-messages', { connection });
const outgoingQueue = new Queue('outgoing-messages', { connection });

module.exports = { incomingQueue, outgoingQueue, connection };
```

---

## Step 6 — Implementasi Sender (Anti-Flood)

### `src/sender/send-queue.js`
```javascript
const { Worker } = require('bullmq');
const { getSocket } = require('../connection/socket');
const { connection } = require('../queue/redis');

// Rate limit: 1 pesan per 3 detik
const SEND_DELAY_MS = 3000;

function startSenderWorker() {
  const worker = new Worker('outgoing-messages', async (job) => {
    const sock = getSocket();
    if (!sock) {
      console.error('❌ Socket not connected');
      return;
    }

    const { jid, text } = job.data;

    // Typing indicator (biar natural)
    await sock.presenceSubscribe(jid);
    await sock.sendPresenceUpdate('composing', jid);

    // Delay natural (simulasi ngetik)
    const typingDelay = Math.min(text.length * 30, 3000);
    await new Promise(r => setTimeout(r, typingDelay));

    // Kirim pesan
    await sock.sendMessage(jid, { text });
    await sock.sendPresenceUpdate('paused', jid);

    console.log(`📤 Sent to ${jid}: ${text.substring(0, 50)}...`);
  }, {
    connection,
    limiter: {
      max: 1,
      duration: SEND_DELAY_MS
    }
  });

  worker.on('failed', (job, err) => {
    console.error(`❌ Send failed: ${err.message}`);
  });

  console.log('📤 Sender worker started');
  return worker;
}

module.exports = { startSenderWorker };
```

---

## Step 7 — Implementasi Message Handler

### `src/listeners/message-handler.js`
```javascript
const { normalizeMessage } = require('../parser/normalizer');
const { incomingQueue } = require('../queue/redis');

async function handleIncomingMessage(msg, botJid) {
  const normalized = normalizeMessage(msg, botJid);
  if (!normalized) return;

  // Hanya proses jika: mention, reply ke bot, atau context aktif
  const shouldProcess = normalized.isMentioned || normalized.isReplyToBot;

  if (!shouldProcess) {
    // Tetap log untuk context (opsional)
    // Bisa disimpan ke DB messages tanpa trigger AI
    return;
  }

  // Push ke queue untuk diproses
  await incomingQueue.add('process', normalized, {
    removeOnComplete: 100,
    removeOnFail: 50
  });

  console.log(`📥 Queued message from ${normalized.senderName}: ${normalized.text.substring(0, 50)}`);
}

module.exports = { handleIncomingMessage };
```

---

## Step 8 — Entry Point

### `src/index.js`
```javascript
const { connectToWhatsApp } = require('./connection/socket');
const { handleIncomingMessage } = require('./listeners/message-handler');
const { startSenderWorker } = require('./sender/send-queue');

async function main() {
  console.log('🚀 Family AI WA Gateway starting...');

  // Start sender worker
  startSenderWorker();

  // Connect to WhatsApp
  const sock = await connectToWhatsApp(async (msg) => {
    await handleIncomingMessage(msg, sock.user?.id);
  });
}

main().catch(console.error);
```

---

## Step 9 — Environment Variables

### `.env.example`
```env
# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Bot
BOT_NAME=assistant
AUTH_DIR=./auth_state

# Logging
LOG_LEVEL=info
```

---

## Verifikasi

- [ ] `npm run dev` → QR code muncul di terminal
- [ ] Scan QR → status `✅ WhatsApp connected!`
- [ ] Kirim pesan di grup → log `📥 Queued message from...`
- [ ] Tag bot → pesan masuk ke Redis queue `incoming-messages`
- [ ] Reply pesan bot → terdeteksi `isReplyToBot: true`
- [ ] Restart service → auto-connect tanpa scan QR ulang
- [ ] Matikan internet 30 detik → `🔄 Reconnecting...` → connect kembali

---

## Troubleshooting

| Masalah | Solusi |
|---|---|
| QR tidak muncul | Cek terminal output, pastikan `printQRInTerminal: true` |
| Auth error setelah restart | Hapus folder `auth_state/`, scan ulang |
| Pesan tidak masuk ke queue | Cek Redis running: `redis-cli ping` → PONG |
| Bot tidak detect mention | Cek `BOT_NAME` di `.env` sesuai nama yang di-tag |
| Reconnect loop | Cek apakah logged out (perlu scan ulang) vs disconnect biasa |
