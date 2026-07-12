'use strict';
const fs = require('fs');
const path = require('path');
const { sendJson, readBody, HttpError } = require('../utils/http');
const { authenticate } = require('../middleware/auth');
const { uid } = require('../db');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function register(router) {
  router.post('/api/upload', async (req, res) => {
    authenticate(req);
    const body = await readBody(req);
    const filename = (body.filename || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
    const dataBase64 = body.dataBase64 || '';
    if (!dataBase64) throw new HttpError(400, 'dataBase64 is required');

    const base64 = dataBase64.includes(',') ? dataBase64.split(',').pop() : dataBase64;
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.length > 10 * 1024 * 1024) throw new HttpError(400, 'File must be smaller than 10MB');

    const storedName = `${uid('f')}-${filename}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, storedName), buffer);

    sendJson(res, 201, { filename, url: `/uploads/${storedName}` });
  });
}

module.exports = { register, UPLOAD_DIR };
