/**
 * @family-ai/wa-gateway — Message Normalizer
 * Parse raw Baileys message ke format standard SAVIA.
 */
const config = require('../config');

/**
 * Extract text dari berbagai tipe pesan WA.
 * @param {object} msg - Raw Baileys message
 * @returns {string|null}
 */
function extractMessageText(msg) {
  if (!msg.message) return null;

  const m = msg.message;

  // Text biasa
  if (m.conversation) return m.conversation;

  // Extended text (reply, mention, link)
  if (m.extendedTextMessage?.text) return m.extendedTextMessage.text;

  // Image/video dengan caption
  if (m.imageMessage?.caption) return m.imageMessage.caption;
  if (m.videoMessage?.caption) return m.videoMessage.caption;

  // Document
  if (m.documentMessage?.caption) return m.documentMessage.caption;

  return null;
}

/**
 * Extract quoted (reply) message text.
 * @param {object} msg - Raw Baileys message
 * @returns {string|null}
 */
function extractQuotedMessage(msg) {
  const contextInfo = msg.message?.extendedTextMessage?.contextInfo;
  if (!contextInfo?.quotedMessage) return null;

  const quoted = contextInfo.quotedMessage;
  return (
    quoted.conversation ||
    quoted.extendedTextMessage?.text ||
    quoted.imageMessage?.caption ||
    null
  );
}

/**
 * Detect apakah SAVIA di-mention di pesan.
 * Check: @botname di text ATAU di mentioned JIDs.
 *
 * @param {object} msg - Raw Baileys message
 * @param {string} botJid - JID bot (dari sock.user.id)
 * @returns {boolean}
 */
function detectMention(msg, botJid) {
  const text = extractMessageText(msg) || '';
  const botName = config.BOT_NAME.toLowerCase();

  // Check nama bot di text (case insensitive)
  if (text.toLowerCase().includes(`@${botName}`)) return true;

  // Check mentioned JIDs
  const mentionedJids =
    msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];

  if (botJid) {
    // Normalize JID (buang :XX suffix)
    const normalizedBotJid = botJid.split(':')[0] + '@s.whatsapp.net';
    if (mentionedJids.includes(normalizedBotJid)) return true;
    if (mentionedJids.includes(botJid)) return true;
  }

  return false;
}

/**
 * Detect apakah pesan ini reply ke pesan bot.
 * @param {object} msg - Raw Baileys message
 * @param {string} botJid - JID bot
 * @returns {boolean}
 */
function detectReplyToBot(msg, botJid) {
  const contextInfo = msg.message?.extendedTextMessage?.contextInfo;
  if (!contextInfo?.participant) {
    // Debug: cek apakah contextInfo ada
    console.log(`🔍 [REPLY-DEBUG] contextInfo exists: ${!!contextInfo}, participant: ${contextInfo?.participant || 'NONE'}`);
    return false;
  }

  const quotedParticipant = contextInfo.participant;

  if (!botJid) return false;

  // Normalize JID comparison
  const normalizedBot = botJid.split(':')[0];
  const normalizedQuoted = quotedParticipant.split(':')[0];

  console.log(`🔍 [REPLY-DEBUG] quotedParticipant: ${quotedParticipant}, botJid: ${botJid}`);
  console.log(`🔍 [REPLY-DEBUG] normalized: ${normalizedQuoted} vs ${normalizedBot} → ${normalizedBot === normalizedQuoted}`);

  return normalizedBot === normalizedQuoted;
}

/**
 * Normalize raw Baileys message ke format standard SAVIA.
 *
 * @param {object} msg - Raw Baileys message
 * @param {string} botJid - JID bot
 * @returns {object|null} Normalized message atau null jika skip
 */
function normalizeMessage(msg, botJid) {
  const text = extractMessageText(msg);
  if (!text) return null;

  const isGroup = msg.key.remoteJid?.endsWith('@g.us') || false;
  const isMentioned = detectMention(msg, botJid);
  const isReplyToBot = detectReplyToBot(msg, botJid);

  return {
    id: msg.key.id,
    groupId: msg.key.remoteJid,
    sender: msg.key.participant || msg.key.remoteJid,
    senderName: msg.pushName || 'Unknown',
    text,
    quotedMessage: extractQuotedMessage(msg),
    isMentioned,
    isReplyToBot,
    isGroup,
    timestamp: new Date(
      (msg.messageTimestamp?.low || msg.messageTimestamp) * 1000
    ).toISOString(),
  };
}

module.exports = {
  normalizeMessage,
  extractMessageText,
  extractQuotedMessage,
  detectMention,
  detectReplyToBot,
};
