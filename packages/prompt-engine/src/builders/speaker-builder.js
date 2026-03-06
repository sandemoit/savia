/**
 * @family-ai/prompt-engine — Speaker Builder
 * Identifikasi siapa yang bicara dan inject info ke prompt.
 */

/**
 * Build speaker section — info orang yang sedang bicara.
 *
 * @param {PrismaClient} prisma
 * @param {string} senderJid - JID pengirim
 * @param {string} senderName - Push name dari WA
 * @returns {Promise<string>}
 */
async function buildSpeakerSection(prisma, senderJid, senderName) {
  // Cari member berdasarkan phone (extract dari JID)
  const phone = senderJid?.split('@')[0] || '';

  let member = null;

  // Coba cari by phone dulu
  if (phone) {
    member = await prisma.familyMember.findFirst({
      where: { phone },
    });
  }

  // Fallback: cari by nama (case insensitive)
  if (!member && senderName) {
    member = await prisma.familyMember.findFirst({
      where: {
        OR: [
          { name: { contains: senderName, mode: 'insensitive' } },
          { nickname: { contains: senderName, mode: 'insensitive' } },
        ],
      },
    });
  }

  let section = '\n## Yang Sedang Bicara:\n';

  if (member) {
    section += `Nama: ${member.name}`;
    if (member.nickname) section += ` (${member.nickname})`;
    section += '\n';

    if (member.role) section += `Peran: ${member.role}\n`;

    // Speaking style
    if (member.speakingStyle && typeof member.speakingStyle === 'object') {
      const style = member.speakingStyle;
      if (style.tone) section += `Gaya bicara target: ${style.tone}\n`;
      if (style.bahasa) section += `Bahasa: ${style.bahasa}\n`;
    }

    section += `→ Sesuaikan jawaban dengan gaya dan preferensi orang ini.\n`;
  } else {
    section += `Nama: ${senderName || 'Tidak dikenal'}\n`;
    section += `→ Belum terdaftar di memory keluarga. Jawab sopan dan netral.\n`;
  }

  return section;
}

module.exports = { buildSpeakerSection };
