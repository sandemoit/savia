/**
 * @family-ai/database
 * Export Prisma client untuk dipakai service lain.
 * Prisma 7: connection URL di-pass via environment variable.
 */
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL,
  log: process.env.NODE_ENV === 'development'
    ? ['query', 'info', 'warn', 'error']
    : ['error'],
});

module.exports = { prisma };
