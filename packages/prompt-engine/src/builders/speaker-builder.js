/**
 * @family-ai/prompt-engine — Speaker Builder
 * Identifikasi siapa yang bicara dan inject info ke prompt.
 */

/**
 * Build speaker section — info orang yang sedang bicara.
 * Match by phone number (dari senderPhone) atau by nama.
 *
 * @param {PrismaClient} prisma
 * @param {string} senderPhone - Nomor HP pengirim (tanpa @s.whatsapp.net)
 * @param {string} senderName - Push name dari WA
 * @returns {Promise<string>}
 */
async function buildSpeakerSection(prisma, senderPhone, senderName) {
  let member = null;

  // Coba cari by phone dulu (paling akurat)
  if (senderPhone) {
    member = await prisma.familyMember.findFirst({
      where: { phone: senderPhone },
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

    // Traits
    if (member.traits && typeof member.traits === 'object') {
      const traits = member.traits;
      if (traits.personality) section += `Kepribadian: ${traits.personality.join(', ')}\n`;
      if (traits.likes) section += `Suka: ${traits.likes.join(', ')}\n`;
      if (traits.dislikes) section += `Tidak suka: ${traits.dislikes.join(', ')}\n`;
    }

    // Preferences
    if (member.preferences && typeof member.preferences === 'object') {
      const prefs = Object.entries(member.preferences)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');
      section += `Preferensi: ${prefs}\n`;
    }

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
