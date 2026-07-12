'use strict';
const { db } = require('../db');
const { sendJson, HttpError } = require('../utils/http');
const { authenticate } = require('../middleware/auth');

function targetIdFor(payload) {
  return payload.role === 'admin' ? 'admin' : payload.sub;
}

function register(router) {
  router.get('/api/notifications', async (req, res) => {
    const payload = authenticate(req);
    const rows = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC').all(targetIdFor(payload));
    sendJson(res, 200, rows.map(r => ({ id: r.id, userId: r.user_id, type: r.type, message: r.message, read: !!r.read, createdAt: r.created_at })));
  });

  router.put('/api/notifications/:id/read', async (req, res, params) => {
    const payload = authenticate(req);
    const row = db.prepare('SELECT * FROM notifications WHERE id = ?').get(params.id);
    if (!row) throw new HttpError(404, 'Notification not found');
    if (row.user_id !== targetIdFor(payload)) throw new HttpError(403, 'You do not have access to this notification');
    db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(row.id);
    sendJson(res, 200, { message: 'Marked as read' });
  });

  router.put('/api/notifications/read-all', async (req, res) => {
    const payload = authenticate(req);
    db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(targetIdFor(payload));
    sendJson(res, 200, { message: 'All notifications marked as read' });
  });
}

module.exports = { register };
