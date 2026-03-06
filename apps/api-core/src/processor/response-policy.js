/**
 * @family-ai/api-core — Response Policy
 * Anti-flood, rate limit, dan aturan response SAVIA.
 */
const { POLICY } = require('@family-ai/shared-types');

// In-memory rate limit tracker (per group)
const lastResponseTime = new Map();

/**
 * Check apakah SAVIA boleh reply sekarang.
 * Rate limit per group: minimal DEBOUNCE_BUSY_MS antar response.
 *
 * @param {string} groupId - Group JID
 * @returns {{ allowed: boolean, reason: string }}
 */
function checkRateLimit(groupId) {
  const now = Date.now();
  const lastTime = lastResponseTime.get(groupId);

  if (lastTime && now - lastTime < POLICY.DEBOUNCE_BUSY_MS) {
    const waitMs = POLICY.DEBOUNCE_BUSY_MS - (now - lastTime);
    return {
      allowed: false,
      reason: `Rate limited — tunggu ${Math.ceil(waitMs / 1000)}s lagi`,
    };
  }

  return { allowed: true, reason: 'OK' };
}

/**
 * Record bahwa SAVIA sudah reply ke group ini.
 * @param {string} groupId
 */
function recordResponse(groupId) {
  lastResponseTime.set(groupId, Date.now());
}

/**
 * Check apakah konten response aman untuk dikirim.
 * Basic content filter.
 *
 * @param {string} response - Response dari AI
 * @returns {{ safe: boolean, filtered: string }}
 */
function filterResponse(response) {
  if (!response || response.trim().length === 0) {
    return { safe: false, filtered: '' };
  }

  // Truncate kalau terlalu panjang (WA max ~65535 chars, tapi kita limit lebih rendah)
  const maxLength = 2000;
  let filtered = response;
  if (filtered.length > maxLength) {
    filtered = filtered.substring(0, maxLength) + '\n\n_(pesan dipotong karena terlalu panjang)_';
  }

  return { safe: true, filtered };
}

module.exports = { checkRateLimit, recordResponse, filterResponse };
