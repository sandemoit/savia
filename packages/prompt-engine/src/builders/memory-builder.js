/**
 * @family-ai/prompt-engine — Memory Builder
 * Query family members + memories dari DB dan format jadi prompt section.
 */
const { POLICY } = require('@family-ai/shared-types');

/**
 * Build memory section dari database.
 * Include: anggota keluarga, traits, preferences, dan top memories.
 *
 * @param {PrismaClient} prisma
 * @returns {Promise<string>}
 */
async function buildMemorySection(prisma) {
  const members = await prisma.familyMember.findMany({
    include: {
      memories: {
        orderBy: { importance: 'desc' },
        take: POLICY.MAX_MEMORIES_PER_MEMBER,
      },
    },
  });

  if (members.length === 0) return '';

  let section = '\n## Anggota Keluarga:\n';

  for (const member of members) {
    // Header: nama (nickname) — role
    section += `\n### ${member.name}`;
    if (member.nickname) section += ` (${member.nickname})`;
    if (member.role) section += ` — ${member.role}`;
    section += '\n';

    // Traits (personality, likes, dislikes)
    if (member.traits && typeof member.traits === 'object') {
      const traits = member.traits;
      if (traits.personality?.length) {
        section += `- Sifat: ${traits.personality.join(', ')}\n`;
      }
      if (traits.likes?.length) {
        section += `- Suka: ${traits.likes.join(', ')}\n`;
      }
      if (traits.dislikes?.length) {
        section += `- Tidak suka: ${traits.dislikes.join(', ')}\n`;
      }
    }

    // Preferences
    if (member.preferences && typeof member.preferences === 'object') {
      const prefs = Object.entries(member.preferences)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');
      if (prefs) section += `- Preferensi: ${prefs}\n`;
    }

    // Memories (top N by importance)
    if (member.memories.length > 0) {
      section += '- Hal yang diingat:\n';
      for (const mem of member.memories) {
        const cat = mem.category ? `[${mem.category}]` : '';
        section += `  - ${cat} ${mem.content}\n`;
      }
    }
  }

  return section;
}

module.exports = { buildMemorySection };
