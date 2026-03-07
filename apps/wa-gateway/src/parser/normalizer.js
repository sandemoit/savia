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
 * Extract phone number dari JID.
 * Hanya extract kalau format @s.whatsapp.net (bukan @lid).
 * @param {string} jid
 * @returns {string|null}
 */
function extractPhoneFromJid(jid) {
  if (!jid) return null;
  if (jid.includes('@s.whatsapp.net')) {
    return jid.split('@')[0].split(':')[0];
  }
  return null;
}

/**
 * Detect apakah SAVIA di-mention di pesan.
 * @param {object} msg - Raw Baileys message
 * @param {string} botJid - JID bot
 * @returns {boolean}
 */
function detectMention(msg, botJid) {
  const text = extractMessageText(msg) || '';
  const botName = config.BOT_NAME.toLowerCase();

  if (text.toLowerCase().includes(`@${botName}`)) return true;

  const mentionedJids =
    msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];

  if (botJid) {
    const normalizedBotJid = botJid.split(':')[0] + '@s.whatsapp.net';
    if (mentionedJids.includes(normalizedBotJid)) return true;
    if (mentionedJids.includes(botJid)) return true;
  }

  return false;
}

/**
 * Detect apakah pesan ini reply ke pesan bot.
 * Support LID format (WhatsApp baru) + phone JID format.
 * @param {object} msg - Raw Baileys message
 * @param {string} botJid - JID bot (phone format)
 * @param {string} botLid - LID bot (linked identity format)
 * @returns {boolean}
 */
function detectReplyToBot(msg, botJid, botLid) {
  const contextInfo = msg.message?.extendedTextMessage?.contextInfo;
  if (!contextInfo?.participant) return false;

  const quotedParticipant = contextInfo.participant;
  if (!botJid) return false;

  // Compare dengan phone JID
  const normalizedBot = botJid.split(':')[0].split('@')[0];
  const normalizedQuoted = quotedParticipant.split(':')[0].split('@')[0];
  if (normalizedBot === normalizedQuoted) return true;

  // Compare dengan LID (WhatsApp format baru di grup)
  if (botLid) {
    const normalizedBotLid = botLid.split(':')[0].split('@')[0];
    if (normalizedBotLid === normalizedQuoted) return true;
  }

  return false;
}

/**
 * Normalize raw Baileys message ke format standard SAVIA.
 * @param {object} msg - Raw Baileys message
 * @param {string} botJid - JID bot
 * @param {string} botLid - LID bot
 * @returns {object|null}
 */
function normalizeMessage(msg, botJid, botLid) {
  const text = extractMessageText(msg);
  if (!text) return null;

  const sender = msg.key.participant || msg.key.remoteJid;
  const isGroup = msg.key.remoteJid?.endsWith('@g.us') || false;
  const isMentioned = detectMention(msg, botJid);
  const isReplyToBot = detectReplyToBot(msg, botJid, botLid);

  return {
    id: msg.key.id,
    groupId: msg.key.remoteJid,
    sender,
    senderPhone: extractPhoneFromJid(sender) || extractPhoneFromJid(botJid && sender),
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
