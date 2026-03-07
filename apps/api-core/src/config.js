/**
 * @family-ai/api-core — Config
 */
require('dotenv').config({ path: '../../.env' });

module.exports = {
  // Database
  DATABASE_URL: process.env.DATABASE_URL,

  // Redis
  REDIS_HOST: process.env.REDIS_HOST || 'localhost',
  REDIS_PORT: parseInt(process.env.REDIS_PORT || '6379', 10),

  // Bot
  BOT_NAME: process.env.BOT_NAME || 'SAVIA',

  // Gemini
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.5-flash',

  // App
  NODE_ENV: process.env.NODE_ENV || 'development',
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  API_PORT: parseInt(process.env.API_PORT || '3001', 10),
  DASHBOARD_ORIGIN: process.env.DASHBOARD_ORIGIN || 'http://localhost:3000',
  ADMIN_TOKEN: process.env.ADMIN_TOKEN || '',
};
