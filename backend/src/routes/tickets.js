'use strict';
const { db, uid, nowIso } = require('../db');
const { sendJson, readBody, HttpError } = require('../utils/http');
const { authenticate, requireRole } = require('../middleware/auth');

function serializeTicket(row) {
  const comments = db.prepare('SELECT * FROM comments WHERE ticket_id = ? ORDER BY created_at ASC').all(row.id)
    .map(c => ({ id: c.id, author: c.author, text: c.text, createdAt: c.created_at }));
  const requester = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(row.created_by);
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    priority: row.priority,
    description: row.description,
    status: row.status,
    attachmentName: row.attachment_name || '',
    attachmentUrl: row.attachment_url || '',
    createdBy: row.created_by,
    requester: requester ? { id: requester.id, name: requester.name, email: requester.email } : null,
    assignedTo: row.assigned_to || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    comments
  };
}

function notify(userId, type, message) {
  db.prepare('INSERT INTO notifications (id,user_id,type,message,read,created_at) VALUES (?,?,?,?,0,?)')
    .run(uid('n'), userId, type, message, nowIso());
}

function register(router) {
  // List tickets — users see only their own, admins see all
  router.get('/api/tickets', async (req, res) => {
    const payload = authenticate(req);
    const rows = payload.role === 'admin'
      ? db.prepare('SELECT * FROM tickets ORDER BY created_at DESC').all()
      : db.prepare('SELECT * FROM tickets WHERE created_by = ? ORDER BY created_at DESC').all(payload.sub);
    sendJson(res, 200, rows.map(serializeTicket));
  });

  router.get('/api/tickets/:id', async (req, res, params) => {
    const payload = authenticate(req);
    const row = db.prepare('SELECT * FROM tickets WHERE id = ?').get(params.id);
    if (!row) throw new HttpError(404, 'Ticket not found');
    if (payload.role === 'user' && row.created_by !== payload.sub) throw new HttpError(403, 'You do not have access to this ticket');
    sendJson(res, 200, serializeTicket(row));
  });

  // Create ticket — user only
  router.post('/api/tickets', async (req, res) => {
    const payload = requireRole(req, 'user');
    const body = await readBody(req);
    const title = (body.title || '').trim();
    const description = (body.description || '').trim();
    if (!title || !description) throw new HttpError(400, 'Title and description are required');

    const category = body.category || 'General';
    const priority = body.priority || 'Medium';
    const id = uid('tk');
    const ts = nowIso();

    db.prepare(`INSERT INTO tickets
      (id,title,category,priority,description,status,attachment_name,attachment_url,created_by,assigned_to,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(id, title, category, priority, description, 'Open', body.attachmentName || '', body.attachmentUrl || '', payload.sub, '', ts, ts);

    notify('admin', 'new_ticket', `New ticket raised: "${title}".`);

    sendJson(res, 201, serializeTicket(db.prepare('SELECT * FROM tickets WHERE id = ?').get(id)));
  });

  // Update ticket — admin only (status / priority / assignedTo)
  router.put('/api/tickets/:id', async (req, res, params) => {
    requireRole(req, 'admin');
    const row = db.prepare('SELECT * FROM tickets WHERE id = ?').get(params.id);
    if (!row) throw new HttpError(404, 'Ticket not found');
    const body = await readBody(req);

    const status = body.status !== undefined ? body.status : row.status;
    const priority = body.priority !== undefined ? body.priority : row.priority;
    const assignedTo = body.assignedTo !== undefined ? body.assignedTo : row.assigned_to;

    db.prepare('UPDATE tickets SET status = ?, priority = ?, assigned_to = ?, updated_at = ? WHERE id = ?')
      .run(status, priority, assignedTo, nowIso(), row.id);

    if (status !== row.status) notify(row.created_by, 'status', `Your ticket "${row.title}" was marked ${status}.`);
    if (assignedTo && assignedTo !== row.assigned_to) notify(row.created_by, 'assignment', `Your ticket "${row.title}" was assigned to ${assignedTo}.`);

    sendJson(res, 200, serializeTicket(db.prepare('SELECT * FROM tickets WHERE id = ?').get(row.id)));
  });

  // Delete ticket — admin only
  router.delete('/api/tickets/:id', async (req, res, params) => {
    requireRole(req, 'admin');
    const row = db.prepare('SELECT * FROM tickets WHERE id = ?').get(params.id);
    if (!row) throw new HttpError(404, 'Ticket not found');
    db.prepare('DELETE FROM comments WHERE ticket_id = ?').run(row.id);
    db.prepare('DELETE FROM tickets WHERE id = ?').run(row.id);
    sendJson(res, 200, { message: 'Ticket deleted' });
  });

  // Add comment — user (own ticket) or admin (any ticket)
  router.post('/api/tickets/:id/comments', async (req, res, params) => {
    const payload = authenticate(req);
    const row = db.prepare('SELECT * FROM tickets WHERE id = ?').get(params.id);
    if (!row) throw new HttpError(404, 'Ticket not found');
    if (payload.role === 'user' && row.created_by !== payload.sub) throw new HttpError(403, 'You do not have access to this ticket');

    const body = await readBody(req);
    const text = (body.text || '').trim();
    if (!text) throw new HttpError(400, 'Comment text is required');

    db.prepare('INSERT INTO comments (id,ticket_id,author,text,created_at) VALUES (?,?,?,?,?)')
      .run(uid('c'), row.id, payload.name, text, nowIso());
    db.prepare('UPDATE tickets SET updated_at = ? WHERE id = ?').run(nowIso(), row.id);

    if (payload.role === 'admin') {
      notify(row.created_by, 'comment', `${payload.name} commented on "${row.title}".`);
    } else {
      notify('admin', 'comment', `${payload.name} commented on "${row.title}".`);
    }

    sendJson(res, 201, serializeTicket(db.prepare('SELECT * FROM tickets WHERE id = ?').get(row.id)));
  });
}

module.exports = { register };
