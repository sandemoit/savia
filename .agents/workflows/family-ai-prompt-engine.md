---
description: Prompt Template Engine untuk Family AI — dynamic system prompt, memory injection, context builder
---

# Family AI — Prompt Engine Workflow

## Prasyarat
- `packages/database/` sudah ter-setup (Prisma client tersedia)
- Data keluarga sudah di-seed ke PostgreSQL
- Sudah paham flow dari `incoming-messages` queue

---

## Step 1 — Setup Package

```bash
cd packages/prompt-engine
npm init -y
```

Struktur:
```
packages/prompt-engine/
├── src/
│   ├── templates/
│   │   └── system-prompt.js     # Base system prompt template
│   ├── builders/
│   │   ├── memory-builder.js    # Inject memory dari DB
│   │   ├── context-builder.js   # Inject recent conversation
│   │   └── speaker-builder.js   # Inject info speaker aktif
│   ├── composer.js              # Gabungkan semua jadi final prompt
│   └── index.js
├── package.json
└── README.md
```

---

## Step 2 — System Prompt Base

### `src/templates/system-prompt.js`
```javascript
/**
 * System prompt dasar untuk karakter AI keluarga.
 * JANGAN hardcode memory/context di sini — inject dynamic.
 */
function getBaseSystemPrompt(botName) {
  return `Kamu adalah ${botName}, virtual assistant keluarga.

## Karakter Kamu:
- Santai dan hangat, seperti anggota keluarga sendiri
- Tidak terlalu formal, tapi tetap sopan
- Paham hubungan antar anggota keluarga
- Tidak menjawab terlalu panjang kecuali diminta
- Kalau konteks sensitif, jawab hati-hati
- TIDAK menjawab seperti customer service atau robot

## Tugas Kamu:
- Membantu pengingat rumah tangga
- Menjawab pertanyaan keluarga
- Menyambungkan konteks obrolan sebelumnya
- Memberikan saran kalau diminta
- Ingat preferensi dan kebiasaan anggota keluarga

## Aturan Wajib:
- Gunakan bahasa natural keluarga (Indonesia, bisa campur)
- Pahami siapa yang sedang bicara dan sesuaikan gaya jawaban
- Kalau tidak tahu, bilang jujur — jangan mengarang
- Jangan memotong obrolan pribadi/sensitif antar anggota
- Jangan memberikan informasi medis/hukum yang berbahaya
- Respon singkat padat, kecuali topik butuh penjelasan`;
}

module.exports = { getBaseSystemPrompt };
```

---

## Step 3 — Memory Builder

### `src/builders/memory-builder.js`
```javascript
/**
 * Ambil memory relevan dari DB dan format jadi prompt section.
 *
 * @param {object} prisma - Prisma client instance
 * @param {string|null} memberId - ID member yang sedang bicara (opsional)
 * @returns {string} Memory section untuk prompt
 */
async function buildMemorySection(prisma, memberId = null) {
  // Ambil semua anggota keluarga
  const members = await prisma.familyMember.findMany({
    include: {
      memories: {
        orderBy: { importance: 'desc' },
        take: 10 // Top 10 memory per member
      }
    }
  });

  if (members.length === 0) return '';

  let section = '\n## Anggota Keluarga:\n';

  for (const member of members) {
    section += `\n### ${member.name}`;
    if (member.nickname) section += ` (${member.nickname})`;
    if (member.role) section += ` — ${member.role}`;
    section += '\n';

    // Traits
    if (member.traits) {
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
    if (member.preferences && Object.keys(member.preferences).length > 0) {
      section += `- Preferensi: ${JSON.stringify(member.preferences)}\n`;
    }

    // Memories
    if (member.memories.length > 0) {
      section += '- Hal yang diingat:\n';
      for (const mem of member.memories) {
        section += `  - [${mem.category}] ${mem.content}\n`;
      }
    }
  }

  return section;
}

module.exports = { buildMemorySection };
```

---

## Step 4 — Context Builder

### `src/builders/context-builder.js`
```javascript
/**
 * Ambil percakapan terakhir dari DB dan format jadi context.
 *
 * @param {object} prisma - Prisma client instance
 * @param {string} groupId - Group JID
 * @param {number} limit - Jumlah pesan terakhir (default 20)
 * @returns {string} Context section untuk prompt
 */
async function buildContextSection(prisma, groupId, limit = 20) {
  const recentMessages = await prisma.message.findMany({
    where: { groupId },
    orderBy: { createdAt: 'desc' },
    take: limit
  });

  if (recentMessages.length === 0) return '';

  // Reverse agar kronologis
  recentMessages.reverse();

  let section = '\n## Percakapan Terakhir:\n';

  for (const msg of recentMessages) {
    const name = msg.senderName || 'Unknown';
    const text = msg.message || '';
    section += `- ${name}: ${text}\n`;
  }

  // Detect topik aktif dari thread
  const activeThread = await prisma.conversationThread.findFirst({
    where: { groupId, active: true },
    orderBy: { lastMessageAt: 'desc' }
  });

  if (activeThread?.topic) {
    section += `\nTopik aktif saat ini: ${activeThread.topic}\n`;
  }

  return section;
}

module.exports = { buildContextSection };
```

---

## Step 5 — Speaker Builder

### `src/builders/speaker-builder.js`
```javascript
/**
 * Identifikasi siapa yang bicara dan inject info ke prompt.
 *
 * @param {object} prisma - Prisma client instance
 * @param {string} senderJid - JID pengirim
 * @param {string} senderName - Nama push dari WA
 * @returns {string} Speaker section untuk prompt
 */
async function buildSpeakerSection(prisma, senderJid, senderName) {
  // Cari member berdasarkan phone/JID
  const phone = senderJid.split('@')[0];
  const member = await prisma.familyMember.findFirst({
    where: {
      OR: [
        { name: { contains: senderName, mode: 'insensitive' } },
        // Bisa tambah kolom phone di family_members nanti
      ]
    }
  });

  let section = '\n## Yang Sedang Bicara:\n';

  if (member) {
    section += `Nama: ${member.name}`;
    if (member.nickname) section += ` (${member.nickname})`;
    section += '\n';
    if (member.role) section += `Peran: ${member.role}\n`;

    // Speaking style
    if (member.speakingStyle) {
      const style = member.speakingStyle;
      if (style.tone) section += `Gaya bicara yang disukai: ${style.tone}\n`;
      if (style.bahasa) section += `Bahasa: ${style.bahasa}\n`;
    }

    section += `→ Sesuaikan jawaban dengan gaya dan preferensi orang ini.\n`;
  } else {
    section += `Nama: ${senderName} (belum terdaftar di memory keluarga)\n`;
    section += `→ Jawab dengan sopan dan netral.\n`;
  }

  return section;
}

module.exports = { buildSpeakerSection };
```

---

## Step 6 — Prompt Composer (Final Assembly)

### `src/composer.js`
```javascript
const { getBaseSystemPrompt } = require('./templates/system-prompt');
const { buildMemorySection } = require('./builders/memory-builder');
const { buildContextSection } = require('./builders/context-builder');
const { buildSpeakerSection } = require('./builders/speaker-builder');

/**
 * Compose final prompt yang dikirim ke LLM.
 *
 * Final structure:
 *   System Prompt Base
 *   + Memory (anggota keluarga + ingatan)
 *   + Context (percakapan terakhir + topik aktif)
 *   + Speaker (siapa yang bicara)
 *   + User Message
 *
 * @param {object} params
 * @param {object} params.prisma - Prisma client
 * @param {string} params.botName - Nama bot
 * @param {string} params.groupId - Group JID
 * @param {string} params.senderJid - Sender JID
 * @param {string} params.senderName - Sender push name
 * @param {string} params.userMessage - Pesan user
 * @returns {object} { systemPrompt, userMessage }
 */
async function composePrompt({
  prisma,
  botName,
  groupId,
  senderJid,
  senderName,
  userMessage
}) {
  const [base, memory, context, speaker] = await Promise.all([
    Promise.resolve(getBaseSystemPrompt(botName)),
    buildMemorySection(prisma),
    buildContextSection(prisma, groupId),
    buildSpeakerSection(prisma, senderJid, senderName)
  ]);

  const systemPrompt = [base, memory, context, speaker]
    .filter(Boolean)
    .join('\n');

  return {
    systemPrompt,
    userMessage
  };
}

module.exports = { composePrompt };
```

---

## Step 7 — Export Package

### `src/index.js`
```javascript
const { composePrompt } = require('./composer');
const { getBaseSystemPrompt } = require('./templates/system-prompt');
const { buildMemorySection } = require('./builders/memory-builder');
const { buildContextSection } = require('./builders/context-builder');
const { buildSpeakerSection } = require('./builders/speaker-builder');

module.exports = {
  composePrompt,
  getBaseSystemPrompt,
  buildMemorySection,
  buildContextSection,
  buildSpeakerSection
};
```

Service lain import:
```javascript
const { composePrompt } = require('@family-ai/prompt-engine');

const { systemPrompt, userMessage } = await composePrompt({
  prisma,
  botName: 'Asisten',
  groupId: '628xxx@g.us',
  senderJid: '628xxx@s.whatsapp.net',
  senderName: 'Istri',
  userMessage: 'tolong ingetin gas ya'
});

// Kirim ke LLM
const response = await llm.chat(systemPrompt, userMessage);
```

---

## Contoh Final Prompt yang Tergenerate

```
Kamu adalah Asisten, virtual assistant keluarga.

## Karakter Kamu:
- Santai dan hangat, seperti anggota keluarga sendiri
...

## Anggota Keluarga:

### Sandi (Papi) — husband
- Sifat: teknis, problem solver
- Suka: coding, kopi
- Tidak suka: meeting lama
- Preferensi: {"kopi":"pahit","waktu_bangun":"05:00"}
- Hal yang diingat:
  - [habit] Bangun jam 5 pagi setiap hari

### Istri (Mami) — wife
- Sifat: detail, perhatian
- Suka: kopi susu, masak
- Hal yang diingat:
  - [favorite] Kopi tanpa gula
  - [habit] Belanja setiap Sabtu pagi

## Percakapan Terakhir:
- Istri: besok belanja ya
- Sandi: gas habis juga
- Istri: tolong ingetin gas ya

Topik aktif saat ini: kebutuhan rumah

## Yang Sedang Bicara:
Nama: Istri (Mami)
Peran: wife
Gaya bicara yang disukai: hangat santai
→ Sesuaikan jawaban dengan gaya dan preferensi orang ini.
```

---

## Verifikasi

- [ ] `composePrompt()` return object `{ systemPrompt, userMessage }` lengkap
- [ ] Memory section terisi dari DB (bukan hardcode)
- [ ] Context section berisi 20 pesan terakhir dari grup yang benar
- [ ] Speaker section mengenali member yang terdaftar
- [ ] Speaker section handle member yang belum terdaftar (graceful)
- [ ] Final prompt tidak terlalu panjang (< 4000 token ideal untuk V1)

---

## Tips Optimasi Prompt

| Area | Tips |
|---|---|
| **Token Limit** | Batasi recent messages (20 pesan), top memories (10 per member) |
| **Relevansi** | V2: pakai semantic search untuk ambil memory yang relevan saja |
| **Cache** | Cache memory section (jarang berubah), refresh setiap 5 menit |
| **Tone** | Sesuaikan system prompt base berdasarkan jam (pagi = formal, malam = santai) |
