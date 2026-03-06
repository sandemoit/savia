/**
 * @family-ai/wa-gateway — Config
 * Load environment variables untuk WA Gateway.
 */
require('dotenv').config({ path: '../../.env' });

module.exports = {
  // Redis
  REDIS_HOST: process.env.REDIS_HOST || 'localhost',
  REDIS_PORT: parseInt(process.env.REDIS_PORT || '6379', 10),

  // Bot
  BOT_NAME: process.env.BOT_NAME || 'SAVIA',
  AUTH_DIR: process.env.AUTH_DIR || './auth_state',

  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
};
