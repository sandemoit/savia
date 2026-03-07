/**
 * @family-ai/api-core — AI Service
 * Orchestrate: prompt engine → Gemini → response.
 */
const { composePrompt } = require('@family-ai/prompt-engine');
const { chat } = require('@family-ai/ai-provider');
const config = require('../config');

/**
 * Process pesan dan generate AI response.
 *
 * @param {PrismaClient} prisma
 * @param {object} params
 * @param {string} params.groupId
 * @param {string} params.senderJid
 * @param {string} params.senderName
 * @param {string} params.userMessage - Pesan yang sudah di-clean
 * @returns {Promise<{text: string, latencyMs: number, systemPrompt: string}>}
 */
async function generateResponse(prisma, { groupId, senderPhone, senderName, userMessage }) {
  // 1. Compose prompt (system prompt + memory + context + speaker)
  const { systemPrompt, userMessage: finalMessage } = await composePrompt({
    prisma,
    botName: config.BOT_NAME,
    groupId,
    senderPhone,
    senderName,
    userMessage,
  });

  // 2. Kirim ke Gemini
  const { text, latencyMs, error } = await chat(systemPrompt, finalMessage);

  if (error) {
    console.warn(`⚠️ Gemini error (fallback used): ${error}`);
  }

  console.log(`🤖 [${config.BOT_NAME}] Response (${latencyMs}ms): ${text.substring(0, 80)}...`);

  return {
    text,
    latencyMs,
    systemPrompt,
    model: config.GEMINI_MODEL,
  };
}

module.exports = { generateResponse };
