/**
 * @family-ai/wa-gateway — Auth State
 * Manage session persistence Baileys.
 * Session disimpan di folder auth_state/ supaya reconnect tanpa QR ulang.
 */
const { useMultiFileAuthState } = require('@whiskeysockets/baileys');
const path = require('path');
const config = require('../config');

/**
 * Load atau buat auth state baru.
 * @returns {Promise<{state, saveCreds}>}
 */
async function getAuthState() {
  const authDir = path.resolve(config.AUTH_DIR);
  console.log(`🔐 Auth state dir: ${authDir}`);
  return await useMultiFileAuthState(authDir);
}

module.exports = { getAuthState };
