/**
 * @family-ai/wa-gateway — Message Handler
 * Handle incoming messages: normalize → push ke queue.
 */
const { createQueue } = require('@family-ai/queue');
const { QUEUES } = require('@family-ai/shared-types');
const { normalizeMessage } = require('../parser/normalizer');

const incomingQueue = createQueue(QUEUES.INCOMING_MESSAGES);

/**
 * Handle pesan masuk dari Baileys.
 * Normalize dan push ke incoming-messages queue jika triggered.
 *
 * @param {object} msg - Raw Baileys message
 * @param {string} botJid - JID bot
 */
async function handleIncomingMessage(msg, botJid) {
  const normalized = normalizeMessage(msg, botJid);
  if (!normalized) return;

  // ========================================
  // Trigger check: mention atau reply ke bot
  // ========================================
  const shouldProcess = normalized.isMentioned || normalized.isReplyToBot;

  if (shouldProcess) {
    // Push ke queue untuk diproses oleh api-core
    await incomingQueue.add('process', normalized, {
      removeOnComplete: 100,
      removeOnFail: 50,
    });

    console.log(
      `📥 [QUEUED] ${normalized.senderName}: ${normalized.text.substring(0, 60)}${normalized.text.length > 60 ? '...' : ''}`,
      normalized.isMentioned ? '(mention)' : '(reply)'
    );
  } else if (normalized.isGroup) {
    // Log non-triggered group messages (untuk context tracking nanti)
    // TODO Sprint 5: simpan ke DB messages untuk context engine
    // console.log(`💬 [CHAT] ${normalized.senderName}: ${normalized.text.substring(0, 40)}`);
  }
}

module.exports = { handleIncomingMessage };
