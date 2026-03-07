const express = require('express');
const cors = require('cors');
const config = require('../config');
const routes = require('./routes');
const { requireAdminToken } = require('./middleware/admin-auth');

function resolveAllowedOrigins() {
  if (!config.DASHBOARD_ORIGIN || config.DASHBOARD_ORIGIN === '*') {
    return '*';
  }

  return config.DASHBOARD_ORIGIN.split(',').map((item) => item.trim());
}

function createApiServer() {
  const app = express();
  const origins = resolveAllowedOrigins();

  app.use(
    cors({
      origin: origins,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-token'],
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', requireAdminToken, routes);

  app.use((err, _req, res, _next) => {
    console.error('API error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApiServer };
