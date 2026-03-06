/**
 * Seed data keluarga untuk SAVIA.
 *
 * ⚠️ EDIT DATA DI BAWAH SESUAI KELUARGA ASLI SEBELUM DIJALANKAN!
 * Data di bawah adalah contoh template.
 *
 * Jalankan: npx prisma db seed (dari packages/database/)
 * Atau: npm run db:seed (dari root)
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding data keluarga SAVIA...\n');

  // ========================================
  // Anggota Keluarga
  // ========================================

  const suami = await prisma.familyMember.upsert({
    where: { phone: '628XXXXXXXXXX' }, // Ganti dengan nomor asli
    update: {},
    create: {
      name: 'Suami',
      nickname: 'Papi',
      phone: '628XXXXXXXXXX',
      role: 'husband',
      traits: {
        personality: ['teknis', 'problem solver', 'sabar'],
        likes: ['coding', 'kopi'],
        dislikes: ['meeting lama'],
      },
      preferences: {
        kopi: 'pahit',
        waktu_bangun: '05:00',
        hobi: 'ngoding',
      },
      speakingStyle: {
        tone: 'santai',
        bahasa: 'campuran indo-english',
        emoji: 'jarang',
      },
    },
  });
  console.log(`✅ ${suami.name} (${suami.role})`);

  const istri = await prisma.familyMember.upsert({
    where: { phone: '628YYYYYYYYY' }, // Ganti dengan nomor asli
    update: {},
    create: {
      name: 'Istri',
      nickname: 'Mami',
      phone: '628YYYYYYYYY',
      role: 'wife',
      traits: {
        personality: ['detail', 'perhatian', 'kreatif'],
        likes: ['masak', 'warna pastel'],
        dislikes: ['dibangunkan mendadak'],
      },
      preferences: {
        kopi: 'tanpa gula',
        waktu_belanja: 'Sabtu pagi',
        makanan: 'pedas',
      },
      speakingStyle: {
        tone: 'hangat santai',
        bahasa: 'indonesia',
        emoji: 'sering',
      },
    },
  });
  console.log(`✅ ${istri.name} (${istri.role})`);

  // ========================================
  // Memory Permanen
  // ========================================

  const memories = [
    // Suami
    {
      memberId: suami.id,
      category: 'habit',
      content: 'Bangun jam 5 pagi setiap hari',
      importance: 8,
    },
    {
      memberId: suami.id,
      category: 'favorite',
      content: 'Kopi pahit tanpa gula',
      importance: 7,
    },
    {
      memberId: suami.id,
      category: 'habit',
      content: 'Sering kerja sampai malam kalau ada project deadline',
      importance: 6,
    },
    // Istri
    {
      memberId: istri.id,
      category: 'favorite',
      content: 'Kopi susu tanpa gula',
      importance: 7,
    },
    {
      memberId: istri.id,
      category: 'habit',
      content: 'Belanja kebutuhan dapur setiap Sabtu pagi',
      importance: 8,
    },
    {
      memberId: istri.id,
      category: 'important_event',
      content: 'Ulang tahun di bulan Maret',
      importance: 9,
    },
    {
      memberId: istri.id,
      category: 'warning',
      content: 'Tidak suka dibangunkan mendadak',
      importance: 7,
    },
  ];

  for (const memory of memories) {
    await prisma.familyMemory.create({ data: memory });
  }
  console.log(`✅ ${memories.length} memories seeded`);

  // ========================================
  // Contoh Reminder
  // ========================================

  await prisma.reminder.create({
    data: {
      title: 'Bayar listrik',
      description: 'Bayar tagihan listrik bulanan',
      recurrence: 'monthly',
      remindAt: new Date('2026-03-20T08:00:00+07:00'),
      targetMember: istri.id,
    },
  });
  console.log('✅ 1 reminder seeded');

  console.log('\n🎉 Seed selesai! Jalankan `npx prisma studio` untuk cek data.');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
