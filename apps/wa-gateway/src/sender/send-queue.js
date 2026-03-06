/**
 * @family-ai/wa-gateway — Send Queue
 * Outgoing message worker dengan anti-flood dan typing indicator.
 */
const { createWorker } = require('@family-ai/queue');
const { QUEUES, POLICY } = require('@family-ai/shared-types');
const { getSocket } = require('../connection/socket');

/**
 * Start worker untuk kirim pesan keluar.
 * Rate limited: max 1 pesan per SEND_DELAY_MS.
 * Ada typing indicator supaya natural.
 */
function startSenderWorker() {
  const worker = createWorker(
    QUEUES.OUTGOING_MESSAGES,
    async (job) => {
      const sock = getSocket();
      if (!sock) {
        throw new Error('Socket not connected — will retry');
      }

      const { jid, text, quotedMsgId } = job.data;

      try {
        // ========================================
        // Typing indicator (biar natural)
        // ========================================
        await sock.presenceSubscribe(jid);
        await sock.sendPresenceUpdate('composing', jid);

        // Delay simulasi ngetik (proporsional ke panjang teks)
        const typingDelay = Math.min(
          text.length * POLICY.TYPING_CHAR_MS,
          POLICY.TYPING_MAX_MS
        );
        await new Promise((r) => setTimeout(r, typingDelay));

        // ========================================
        // Kirim pesan
        // ========================================
        const messageOptions = { text };

        // Kalau ini reply ke pesan tertentu
        if (quotedMsgId) {
          messageOptions.quoted = {
            key: {
              remoteJid: jid,
              id: quotedMsgId,
            },
          };
        }

        await sock.sendMessage(jid, messageOptions);

        // Stop typing
        await sock.sendPresenceUpdate('paused', jid);

        console.log(
          `📤 [${QUEUES.OUTGOING_MESSAGES}] Sent to ${jid.substring(0, 15)}...: ${text.substring(0, 60)}${text.length > 60 ? '...' : ''}`
        );
      } catch (err) {
        console.error(`❌ Send failed to ${jid}:`, err.message);
        throw err; // BullMQ akan retry
      }
    },
    {
      // Rate limiter: max 1 pesan per 3 detik
      limiter: {
        max: 1,
        duration: POLICY.SEND_DELAY_MS,
      },
      concurrency: 1,
    }
  );

  return worker;
}

module.exports = { startSenderWorker };
