/**
 * @family-ai/api-core — Message Logger
 * Simpan chat masuk dan response AI ke database.
 */

/**
 * Log pesan masuk ke tabel messages.
 *
 * @param {PrismaClient} prisma
 * @param {object} message - Normalized message
 */
async function logIncomingMessage(prisma, message) {
  try {
    await prisma.message.create({
      data: {
        groupId: message.groupId,
        senderName: message.senderName,
        senderJid: message.sender,
        message: message.text,
        quotedMessage: message.quotedMessage || null,
        mentioned: message.isMentioned || false,
        replyToBot: message.isReplyToBot || false,
      },
    });
  } catch (err) {
    console.error('⚠️ Failed to log message:', err.message);
  }
}

/**
 * Log response AI ke tabel ai_logs.
 *
 * @param {PrismaClient} prisma
 * @param {string} prompt - System prompt yang dikirim
 * @param {string} response - Response dari AI
 * @param {string} model - Nama model
 * @param {number} latencyMs - Waktu response
 */
async function logAiResponse(prisma, prompt, response, model, latencyMs) {
  try {
    await prisma.aiLog.create({
      data: {
        prompt: prompt.substring(0, 5000), // Truncate prompt panjang
        response,
        model,
        latencyMs,
      },
    });
  } catch (err) {
    console.error('⚠️ Failed to log AI response:', err.message);
  }
}

module.exports = { logIncomingMessage, logAiResponse };
