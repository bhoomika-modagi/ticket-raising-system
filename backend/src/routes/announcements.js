'use strict';
const { db, uid, nowIso } = require('../db');
const { sendJson, readBody, HttpError } = require('../utils/http');
const { authenticate, requireRole } = require('../middleware/auth');

function register(router) {
  router.get('/api/announcements', async (req, res) => {
    authenticate(req); // any signed-in role may view
    const rows = db.prepare('SELECT * FROM announcements ORDER BY created_at DESC').all();
    sendJson(res, 200, rows.map(r => ({ id: r.id, title: r.title, message: r.message, createdAt: r.created_at })));
  });

  router.post('/api/announcements', async (req, res) => {
    requireRole(req, 'admin');
    const body = await readBody(req);
    const title = (body.title || '').trim();
    const message = (body.message || '').trim();
    if (!title || !message) throw new HttpError(400, 'Title and message are required');

    const id = uid('an');
    const ts = nowIso();
    db.prepare('INSERT INTO announcements (id,title,message,created_at) VALUES (?,?,?,?)').run(id, title, message, ts);

    const users = db.prepare('SELECT id FROM users').all();
    const insertNotif = db.prepare('INSERT INTO notifications (id,user_id,type,message,read,created_at) VALUES (?,?,?,?,0,?)');
    users.forEach(u => insertNotif.run(uid('n'), u.id, 'announcement', `${title}: ${message}`, ts));

    sendJson(res, 201, { id, title, message, createdAt: ts });
  });
}

module.exports = { register };
