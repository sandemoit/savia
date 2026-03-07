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
 * - Triggered (mention/reply) → push ke incoming-messages queue → AI reply
 * - Non-triggered (chat biasa) → push ke context-messages queue → DB log only
 *
 * @param {object} msg - Raw Baileys message
 * @param {string} botJid - JID bot
 * @param {string} botLid - LID bot
 */
async function handleIncomingMessage(msg, botJid, botLid) {
  const normalized = normalizeMessage(msg, botJid, botLid);
  if (!normalized) return;

  const shouldProcess = normalized.isMentioned || normalized.isReplyToBot;

  if (shouldProcess) {
    // Push ke queue → api-core process + AI reply
    await incomingQueue.add('process', normalized, {
      removeOnComplete: 100,
      removeOnFail: 50,
    });

    console.log(
      `📥 [QUEUED] ${normalized.senderName}: ${normalized.text.substring(0, 60)}${normalized.text.length > 60 ? '...' : ''}`,
      normalized.isMentioned ? '(mention)' : '(reply)'
    );
  } else if (normalized.isGroup) {
    // Log pesan grup non-triggered → simpan ke DB untuk context
    await incomingQueue.add('context', normalized, {
      removeOnComplete: 50,
      removeOnFail: 20,
    });
  }
}

module.exports = { handleIncomingMessage };
