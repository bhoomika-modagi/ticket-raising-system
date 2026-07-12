'use strict';
const { db } = require('../db');
const { sendJson, readBody, HttpError } = require('../utils/http');
const { hashPassword, verifyPassword } = require('../utils/crypto');
const { authenticate } = require('../middleware/auth');
const { publicUser } = require('./auth');

function register(router) {
  router.get('/api/users/me', async (req, res) => {
    const payload = authenticate(req);
    if (payload.role !== 'user') throw new HttpError(403, 'This action requires user access');
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    if (!row) throw new HttpError(404, 'User not found');
    sendJson(res, 200, publicUser(row));
  });

  router.put('/api/users/me', async (req, res) => {
    const payload = authenticate(req);
    if (payload.role !== 'user') throw new HttpError(403, 'This action requires user access');
    const body = await readBody(req);
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    if (!row) throw new HttpError(404, 'User not found');

    const name = body.name !== undefined ? String(body.name).trim() || row.name : row.name;
    const phone = body.phone !== undefined ? String(body.phone).trim() : row.phone;
    const department = body.department !== undefined ? String(body.department).trim() : row.department;

    db.prepare('UPDATE users SET name = ?, phone = ?, department = ? WHERE id = ?').run(name, phone, department, row.id);
    sendJson(res, 200, publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(row.id)));
  });

  router.put('/api/users/me/password', async (req, res) => {
    const payload = authenticate(req);
    if (payload.role !== 'user') throw new HttpError(403, 'This action requires user access');
    const body = await readBody(req);
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    if (!row) throw new HttpError(404, 'User not found');

    if (!body.currentPassword || !body.newPassword || body.newPassword.length < 6) {
      throw new HttpError(400, 'Current password and a new password of at least 6 characters are required');
    }
    if (!verifyPassword(body.currentPassword, row.password)) {
      throw new HttpError(401, 'Current password is incorrect');
    }
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashPassword(body.newPassword), row.id);
    sendJson(res, 200, { message: 'Password updated successfully' });
  });
}

module.exports = { register };
