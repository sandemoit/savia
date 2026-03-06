/**
 * @family-ai/shared-types
 * Constants, enums, dan utility untuk seluruh SAVIA system.
 */

// ============================================
// Bot Configuration
// ============================================
const BOT_NAME = process.env.BOT_NAME || 'SAVIA';

// ============================================
// Queue Names
// ============================================
const QUEUES = {
  INCOMING_MESSAGES: 'incoming-messages',
  OUTGOING_MESSAGES: 'outgoing-messages',
  SCHEDULED_TASKS: 'scheduled-tasks',
};

// ============================================
// Memory Categories
// ============================================
const MEMORY_CATEGORIES = {
  HABIT: 'habit',
  FAVORITE: 'favorite',
  IMPORTANT_EVENT: 'important_event',
  WARNING: 'warning',
};

// ============================================
// Family Roles
// ============================================
const FAMILY_ROLES = {
  HUSBAND: 'husband',
  WIFE: 'wife',
  CHILD: 'child',
  PARENT: 'parent',
  SIBLING: 'sibling',
};

// ============================================
// Trigger Types
// ============================================
const TRIGGER_TYPES = {
  MENTION: 'mention',
  REPLY: 'reply',
  CONTEXT: 'context',
};

// ============================================
// Response Policy
// ============================================
const POLICY = {
  SEND_DELAY_MS: 3000,          // Delay antar pesan keluar (anti-flood)
  TYPING_MAX_MS: 3000,          // Max typing indicator
  TYPING_CHAR_MS: 30,           // Delay per karakter (simulasi ngetik)
  RATE_LIMIT_WINDOW_MS: 10000,  // Window rate limit
  MAX_CONTEXT_MESSAGES: 20,     // Pesan terakhir untuk context
  MAX_MEMORIES_PER_MEMBER: 10,  // Top memories per member
  DEBOUNCE_BUSY_MS: 10000,      // Debounce kalau chat ramai
};

module.exports = {
  BOT_NAME,
  QUEUES,
  MEMORY_CATEGORIES,
  FAMILY_ROLES,
  TRIGGER_TYPES,
  POLICY,
};
