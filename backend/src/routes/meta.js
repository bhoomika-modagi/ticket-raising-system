'use strict';
const { db } = require('../db');
const { sendJson, readBody, HttpError } = require('../utils/http');
const { requireRole } = require('../middleware/auth');

function register(router) {
  // Categories — public read, admin write
  router.get('/api/categories', async (req, res) => {
    sendJson(res, 200, db.prepare('SELECT name FROM categories ORDER BY name ASC').all().map(r => r.name));
  });
  router.post('/api/categories', async (req, res) => {
    requireRole(req, 'admin');
    const body = await readBody(req);
    const name = (body.name || '').trim();
    if (!name) throw new HttpError(400, 'Category name is required');
    const exists = db.prepare('SELECT name FROM categories WHERE name = ?').get(name);
    if (exists) throw new HttpError(409, 'Category already exists');
    db.prepare('INSERT INTO categories (name) VALUES (?)').run(name);
    sendJson(res, 201, db.prepare('SELECT name FROM categories ORDER BY name ASC').all().map(r => r.name));
  });
  router.delete('/api/categories/:name', async (req, res, params) => {
    requireRole(req, 'admin');
    db.prepare('DELETE FROM categories WHERE name = ?').run(params.name);
    sendJson(res, 200, db.prepare('SELECT name FROM categories ORDER BY name ASC').all().map(r => r.name));
  });

  // Priorities — public read, admin write
  router.get('/api/priorities', async (req, res) => {
    sendJson(res, 200, db.prepare('SELECT name FROM priorities ORDER BY name ASC').all().map(r => r.name));
  });
  router.post('/api/priorities', async (req, res) => {
    requireRole(req, 'admin');
    const body = await readBody(req);
    const name = (body.name || '').trim();
    if (!name) throw new HttpError(400, 'Priority name is required');
    const exists = db.prepare('SELECT name FROM priorities WHERE name = ?').get(name);
    if (exists) throw new HttpError(409, 'Priority already exists');
    db.prepare('INSERT INTO priorities (name) VALUES (?)').run(name);
    sendJson(res, 201, db.prepare('SELECT name FROM priorities ORDER BY name ASC').all().map(r => r.name));
  });
  router.delete('/api/priorities/:name', async (req, res, params) => {
    requireRole(req, 'admin');
    db.prepare('DELETE FROM priorities WHERE name = ?').run(params.name);
    sendJson(res, 200, db.prepare('SELECT name FROM priorities ORDER BY name ASC').all().map(r => r.name));
  });

  // Team members — public read (used to populate assignment dropdowns)
  router.get('/api/team', async (req, res) => {
    sendJson(res, 200, db.prepare('SELECT name FROM team_members ORDER BY name ASC').all().map(r => r.name));
  });
}

module.exports = { register };
