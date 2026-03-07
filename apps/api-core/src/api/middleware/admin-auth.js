const config = require('../../config');

function getTokenFromRequest(req) {
  const adminHeader = req.headers['x-admin-token'];
  if (adminHeader) {
    return adminHeader;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return null;
  }

  const [scheme, token] = authHeader.split(' ');
  if (scheme && scheme.toLowerCase() === 'bearer' && token) {
    return token;
  }

  return null;
}

function requireAdminToken(req, res, next) {
  if (!config.ADMIN_TOKEN) {
    return res.status(500).json({
      error: 'ADMIN_TOKEN is not configured',
    });
  }

  const token = getTokenFromRequest(req);
  if (!token || token !== config.ADMIN_TOKEN) {
    return res.status(401).json({
      error: 'Unauthorized',
    });
  }

  return next();
}

module.exports = {
  requireAdminToken,
};
