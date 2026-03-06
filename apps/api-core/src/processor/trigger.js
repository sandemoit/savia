/**
 * @family-ai/api-core — Trigger Detection
 * Tentukan apakah pesan perlu diproses oleh AI.
 */
const { TRIGGER_TYPES } = require('@family-ai/shared-types');

/**
 * Analyze trigger dari normalized message.
 *
 * @param {object} message - Normalized message dari wa-gateway
 * @returns {{ shouldProcess: boolean, triggerType: string|null, cleanText: string }}
 */
function analyzeTrigger(message) {
  const { isMentioned, isReplyToBot, text } = message;

  // Bersihkan mention tag dari text
  let cleanText = text
    .replace(/@savia/gi, '')   // Hapus @SAVIA
    .replace(/@\d+/g, '')      // Hapus @628xxx
    .trim();

  if (isMentioned) {
    return {
      shouldProcess: true,
      triggerType: TRIGGER_TYPES.MENTION,
      cleanText,
    };
  }

  if (isReplyToBot) {
    return {
      shouldProcess: true,
      triggerType: TRIGGER_TYPES.REPLY,
      cleanText: cleanText || text, // Kalau after clean kosong, pakai original
    };
  }

  return {
    shouldProcess: false,
    triggerType: null,
    cleanText: text,
  };
}

module.exports = { analyzeTrigger };
