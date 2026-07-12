'use strict';
const { verify } = require('../utils/crypto');
const { HttpError } = require('../utils/http');

function authenticate(req) {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = verify(token);
  if (!payload) throw new HttpError(401, 'Missing or invalid authentication token');
  return payload; // { sub, role, name, email, iat, exp }
}

function requireRole(req, role) {
  const payload = authenticate(req);
  if (payload.role !== role) throw new HttpError(403, `This action requires ${role} access`);
  return payload;
}

module.exports = { authenticate, requireRole };
