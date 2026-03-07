/**
 * @family-ai/scheduler
 * SAVIA Scheduler Service — reminder & jadwal rumah tangga.
 * Phase 2 akan implement cron jobs lengkap.
 * Untuk sekarang: keep-alive process, ready untuk Phase 2.
 */
require('dotenv').config({ path: '../../.env' });

const config = {
  BOT_NAME: process.env.BOT_NAME || 'SAVIA',
  NODE_ENV: process.env.NODE_ENV || 'development',
};

async function main() {
  console.log('');
  console.log('╔══════════════════════════════════════╗');
  console.log(`║   ⏰ ${config.BOT_NAME} — Scheduler            ║`);
  console.log('╠══════════════════════════════════════╣');
  console.log('║   Status: Standby (Phase 2)          ║');
  console.log('╚══════════════════════════════════════╝');
  console.log('');
  console.log('✅ Scheduler running — waiting for Phase 2 implementation...');
  console.log('   Future: reminder, jadwal rumah, tagihan, ulang tahun\n');

  // Keep process alive
  setInterval(() => {
    // Heartbeat setiap 5 menit
    if (config.NODE_ENV === 'development') {
      console.log(`💓 [${new Date().toISOString()}] Scheduler heartbeat`);
    }
  }, 5 * 60 * 1000);
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Scheduler stopped.');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Scheduler stopped.');
  process.exit(0);
});

main().catch((err) => {
  console.error('💥 Scheduler error:', err);
  process.exit(1);
});
