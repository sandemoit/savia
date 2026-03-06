---
description: Setup database PostgreSQL untuk Family AI — schema, migration, seed data keluarga
---

# Family AI — Database Setup Workflow

## Prasyarat
- PostgreSQL 16+ running (via Docker atau langsung di VPS)
- Node.js >= 20 LTS
- Monorepo sudah ter-setup (`packages/database/` ada)

---

## Step 1 — Setup Prisma di `packages/database/`

```bash
cd packages/database
npm init -y
npm install prisma @prisma/client
npx prisma init --datasource-provider postgresql
```

Konfigurasi `.env`:
```env
DATABASE_URL="postgresql://family:PASSWORD@localhost:5432/family_ai?schema=public"
```

---

## Step 2 — Buat Schema Prisma

File: `packages/database/prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model FamilyMember {
  id            String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  name          String   @db.VarChar(100)
  nickname      String?  @db.VarChar(100)
  role          String?  @db.VarChar(50)
  traits        Json?    @db.JsonB
  preferences   Json?    @db.JsonB
  speakingStyle Json?    @map("speaking_style") @db.JsonB
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @default(now()) @updatedAt @map("updated_at")

  memories  FamilyMemory[]
  reminders Reminder[]

  @@map("family_members")
}

model FamilyMemory {
  id         String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  memberId   String   @map("member_id") @db.Uuid
  category   String?  @db.VarChar(50)
  content    String
  importance Int      @default(1)
  createdAt  DateTime @default(now()) @map("created_at")

  member FamilyMember @relation(fields: [memberId], references: [id], onDelete: Cascade)

  @@map("family_memories")
}

model ConversationThread {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  groupId       String?   @map("group_id") @db.VarChar(100)
  topic         String?   @db.VarChar(255)
  lastMessageAt DateTime? @map("last_message_at")
  active        Boolean   @default(true)

  @@map("conversation_threads")
}

model Message {
  id            String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  groupId       String?  @map("group_id") @db.VarChar(100)
  senderName    String?  @map("sender_name") @db.VarChar(100)
  senderJid     String?  @map("sender_jid") @db.VarChar(100)
  message       String?
  quotedMessage String?  @map("quoted_message")
  mentioned     Boolean  @default(false)
  replyToBot    Boolean  @default(false) @map("reply_to_bot")
  createdAt     DateTime @default(now()) @map("created_at")

  @@map("messages")
}

model Reminder {
  id           String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  title        String    @db.VarChar(255)
  description  String?
  remindAt     DateTime? @map("remind_at")
  targetMember String?   @map("target_member") @db.Uuid
  done         Boolean   @default(false)

  member FamilyMember? @relation(fields: [targetMember], references: [id])

  @@map("reminders")
}

model AiLog {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  prompt    String?
  response  String?
  model     String?  @db.VarChar(50)
  latencyMs Int?     @map("latency_ms")
  createdAt DateTime @default(now()) @map("created_at")

  @@map("ai_logs")
}
```

---

## Step 3 — Jalankan Migration

```bash
npx prisma migrate dev --name init_family_ai
```

Verifikasi:
```bash
npx prisma studio
```
Buka browser → pastikan semua tabel sudah terbuat.

---

## Step 4 — Seed Data Keluarga Awal

File: `packages/database/prisma/seed.js`

```javascript
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Contoh: tambahkan anggota keluarga
  const suami = await prisma.familyMember.create({
    data: {
      name: 'Sandi',
      nickname: 'Papi',
      role: 'husband',
      traits: {
        personality: ['teknis', 'problem solver'],
        likes: ['coding', 'kopi'],
        dislikes: ['meeting lama']
      },
      preferences: {
        kopi: 'pahit',
        waktu_bangun: '05:00'
      },
      speakingStyle: {
        tone: 'santai',
        bahasa: 'campuran indo-english'
      }
    }
  });

  // Tambah memory
  await prisma.familyMemory.create({
    data: {
      memberId: suami.id,
      category: 'habit',
      content: 'Bangun jam 5 pagi setiap hari',
      importance: 8
    }
  });

  console.log('✅ Seed data berhasil!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

Jalankan:
```bash
npx prisma db seed
```

> **Note**: Edit seed data sesuai keluarga yang sebenarnya sebelum dijalankan.

---

## Step 5 — Export Prisma Client untuk Service Lain

File: `packages/database/index.js`
```javascript
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = { prisma };
```

Service lain bisa import:
```javascript
const { prisma } = require('@family-ai/database');
```

---

## Verifikasi

- [ ] Semua 6 tabel terbuat di PostgreSQL
- [ ] Prisma Studio bisa buka dan browse data
- [ ] Seed data masuk dengan benar
- [ ] Service lain bisa import dan query via Prisma Client

---

## Referensi Schema

| Tabel | Fungsi |
|---|---|
| `family_members` | Data anggota keluarga + traits + preferences |
| `family_memories` | Memory permanen (habit, favorite, event, warning) |
| `conversation_threads` | Tracking topik obrolan aktif |
| `messages` | Log semua chat masuk |
| `reminders` | Jadwal & reminder rumah tangga |
| `ai_logs` | Audit setiap prompt & response AI |

### Contoh `traits` JSON
```json
{
  "personality": ["humoris", "sensitif"],
  "likes": ["kopi pahit", "warna pastel"],
  "dislikes": ["dibangunkan mendadak"]
}
```

### Memory Categories
- `habit` — kebiasaan sehari-hari
- `favorite` — hal favorit
- `important_event` — kejadian penting
- `warning` — hal yang harus dihindari/diwaspadai
