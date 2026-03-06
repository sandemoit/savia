/**
 * @family-ai/prompt-engine — Context Builder
 * Ambil percakapan terakhir + topik aktif untuk context prompt.
 */
const { POLICY } = require('@family-ai/shared-types');

/**
 * Build context section dari recent messages dan active thread.
 *
 * @param {PrismaClient} prisma
 * @param {string} groupId - Group JID
 * @param {number} limit - Jumlah pesan terakhir
 * @returns {Promise<string>}
 */
async function buildContextSection(prisma, groupId, limit = POLICY.MAX_CONTEXT_MESSAGES) {
  // Ambil pesan terakhir dari grup ini
  const recentMessages = await prisma.message.findMany({
    where: { groupId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  if (recentMessages.length === 0) return '';

  // Reverse supaya kronologis (paling lama → terbaru)
  recentMessages.reverse();

  let section = '\n## Percakapan Terakhir:\n';

  for (const msg of recentMessages) {
    const name = msg.senderName || 'Unknown';
    const text = msg.message || '';
    // Truncate pesan panjang
    const truncated = text.length > 200 ? text.substring(0, 200) + '...' : text;
    section += `- ${name}: ${truncated}\n`;
  }

  // Cek topik aktif
  const activeThread = await prisma.conversationThread.findFirst({
    where: { groupId, active: true },
    orderBy: { lastMessageAt: 'desc' },
  });

  if (activeThread?.topic) {
    section += `\nTopik aktif saat ini: ${activeThread.topic}\n`;
  }

  return section;
}

module.exports = { buildContextSection };
