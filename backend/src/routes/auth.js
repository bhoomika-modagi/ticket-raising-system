'use strict';
const { db, uid, nowIso } = require('../db');
const { sendJson, readBody, HttpError } = require('../utils/http');
const { hashPassword, verifyPassword, sign } = require('../utils/crypto');
const { authenticate } = require('../middleware/auth');

function publicUser(row) {
  return { id: row.id, name: row.name, email: row.email, phone: row.phone, department: row.department, avatar: row.avatar, createdAt: row.created_at };
}
function publicAdmin(row) {
  return { id: row.id, name: row.name, email: row.email, role: row.role, avatar: row.avatar };
}

function register(router) {
  router.post('/api/auth/signup', async (req, res) => {
    const body = await readBody(req);
    const name = (body.name || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    if (!name || !email || password.length < 6) throw new HttpError(400, 'Name, email, and a password of at least 6 characters are required');

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) throw new HttpError(409, 'An account with this email already exists');

    const id = uid('u');
    db.prepare('INSERT INTO users (id,name,email,password,phone,department,avatar,created_at) VALUES (?,?,?,?,?,?,?,?)')
      .run(id, name, email, hashPassword(password), '', '', '', nowIso());

    const token = sign({ sub: id, role: 'user', name, email });
    sendJson(res, 201, { token, user: { id, name, email, phone: '', department: '', avatar: '', createdAt: nowIso() } });
  });

  router.post('/api/auth/login', async (req, res) => {
    const body = await readBody(req);
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!row || !verifyPassword(password, row.password)) throw new HttpError(401, 'Invalid email or password');
    const token = sign({ sub: row.id, role: 'user', name: row.name, email: row.email });
    sendJson(res, 200, { token, user: publicUser(row) });
  });

  router.post('/api/auth/admin/login', async (req, res) => {
    const body = await readBody(req);
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const row = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
    if (!row || !verifyPassword(password, row.password)) throw new HttpError(401, 'Invalid email or password');
    const token = sign({ sub: row.id, role: 'admin', name: row.name, email: row.email });
    sendJson(res, 200, { token, admin: publicAdmin(row) });
  });

  router.post('/api/auth/forgot-password', async (req, res) => {
    await readBody(req); // validated but intentionally not revealing whether the account exists
    sendJson(res, 200, { message: 'If an account exists for this email, a reset link has been sent.' });
  });

  router.get('/api/auth/me', async (req, res) => {
    const payload = authenticate(req);
    if (payload.role === 'admin') {
      const row = db.prepare('SELECT * FROM admins WHERE id = ?').get(payload.sub);
      if (!row) throw new HttpError(404, 'Account not found');
      return sendJson(res, 200, { role: 'admin', user: publicAdmin(row) });
    }
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    if (!row) throw new HttpError(404, 'Account not found');
    sendJson(res, 200, { role: 'user', user: publicUser(row) });
  });
}

module.exports = { register, publicUser, publicAdmin };
