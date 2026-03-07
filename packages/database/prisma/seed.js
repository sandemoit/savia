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
const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL,
});

async function main() {
  console.log('🌱 Seeding data keluarga SAVIA...\n');

  // ========================================
  // Anggota Keluarga
  // ========================================

  const suami = await prisma.familyMember.upsert({
    where: { phone: '6285117684026' }, // Ganti dengan nomor asli
    update: {},
    create: {
      name: 'Suami',
      nickname: 'Papa',
      phone: '6285117684026',
      role: 'husband',
      traits: {
        personality: ['teknis', 'problem solver', 'sabar', 'logical', 'penuh perhitungan'],
        likes: ['coding', 'sepak bola', 'ngoprek hardware dan software'],
        dislikes: ['meeting lama', 'istri ngebantah', 'di ajak ngomong pas ngantuk', 'dibentak'],
      },
      preferences: {
        kopi: 'gula normal',
        waktu_bangun: '06:00',
        hobi: 'ngoding',
      },
      speakingStyle: {
        tone: 'santai',
        bahasa: 'palembang campuran indonesia',
        emoji: 'jarang',
      },
    },
  });
  console.log(`✅ ${suami.name} (${suami.role})`);

  const istri = await prisma.familyMember.upsert({
    where: { phone: '6285183046694' }, // Ganti dengan nomor asli
    update: {},
    create: {
      name: 'Istri',
      nickname: 'Bunda',
      phone: '6285183046694',
      role: 'wife',
      traits: {
        personality: ['detail', 'perhatian', 'kreatif', 'lembut', 'cerdas'],
        likes: ['masak', 'warna pink', 'scroll'],
        dislikes: ['dibentak', 'dimarahi depan umum'],
      },
      preferences: {
        kopi: 'gula normal',
        waktu_belanja: 'Habis gajihan tiap akhir bulan atau awal bulan',
        makanan: 'pedas',
      },
      speakingStyle: {
        tone: 'hangat santai',
        bahasa: 'palembang',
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
      content: 'Bangun random jam berapa aja di pagi hari',
      importance: 7,
    },
    {
      memberId: suami.id,
      category: 'favorite',
      content: 'masakan gurih buatan istri',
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
      content: 'Kopi & Matcha',
      importance: 7,
    },
    {
      memberId: istri.id,
      category: 'habit',
      content: 'Scroll sosmed & Masak kalo ga males',
      importance: 8,
    },
    {
      memberId: istri.id,
      category: 'important_event',
      content: 'Ulang tahun di bulan Mei',
      importance: 9,
    },
    {
      memberId: istri.id,
      category: 'warning',
      content: 'Tidak suka di marahi depan umum',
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
      title: 'Bayar Kontrakan',
      description: 'Bayar tagihan kontrakan bulanan',
      recurrence: 'monthly',
      remindAt: new Date('2026-04-02T08:00:00+07:00'),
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
