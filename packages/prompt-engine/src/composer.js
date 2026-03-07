/**
 * @family-ai/prompt-engine — Prompt Composer
 * Gabungkan semua sections jadi final prompt untuk LLM.
 *
 * Structure:
 *   Base System Prompt
 *   + Memory (keluarga + ingatan)
 *   + Context (chat terakhir + topik)
 *   + Speaker (siapa yang bicara)
 */
const { getBaseSystemPrompt } = require('./templates/system-prompt');
const { buildMemorySection } = require('./builders/memory-builder');
const { buildContextSection } = require('./builders/context-builder');
const { buildSpeakerSection } = require('./builders/speaker-builder');

/**
 * Compose final prompt — system prompt + user message.
 *
 * @param {object} params
 * @param {PrismaClient} params.prisma
 * @param {string} params.botName - Nama bot (default: SAVIA)
 * @param {string} params.groupId - Group JID
 * @param {string} params.senderJid - Sender JID
 * @param {string} params.senderName - Sender push name
 * @param {string} params.userMessage - Pesan dari user
 * @returns {Promise<{systemPrompt: string, userMessage: string}>}
 */
async function composePrompt({
  prisma,
  botName = 'SAVIA',
  groupId,
  senderPhone,
  senderName,
  userMessage,
}) {
  // Build semua section secara parallel
  const [base, memory, context, speaker] = await Promise.all([
    Promise.resolve(getBaseSystemPrompt(botName)),
    buildMemorySection(prisma),
    buildContextSection(prisma, groupId),
    buildSpeakerSection(prisma, senderPhone, senderName),
  ]);

  // Gabungkan jadi 1 system prompt
  const systemPrompt = [base, memory, context, speaker]
    .filter(Boolean)
    .join('\n');

  return {
    systemPrompt,
    userMessage,
  };
}

module.exports = { composePrompt };
