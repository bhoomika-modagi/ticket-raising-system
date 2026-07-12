'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const { Router } = require('./src/router');
const { setCors, sendJson, HttpError } = require('./src/utils/http');
const { UPLOAD_DIR } = require('./src/routes/upload');

const router = new Router();
require('./src/routes/auth').register(router);
require('./src/routes/users').register(router);
require('./src/routes/tickets').register(router);
require('./src/routes/notifications').register(router);
require('./src/routes/meta').register(router);
require('./src/routes/announcements').register(router);
require('./src/routes/upload').register(router);

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.pdf': 'application/pdf', '.txt': 'text/plain' };

const server = http.createServer(async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = decodeURIComponent(url.pathname);

  // Serve uploaded attachments statically
  if (pathname.startsWith('/uploads/')) {
    const filePath = path.join(UPLOAD_DIR, pathname.replace('/uploads/', ''));
    if (filePath.startsWith(UPLOAD_DIR) && fs.existsSync(filePath)) {
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      return fs.createReadStream(filePath).pipe(res);
    }
    res.writeHead(404); return res.end('Not found');
  }

  if (pathname === '/api/health') {
    return sendJson(res, 200, { status: 'ok', time: new Date().toISOString() });
  }

  const match = router.match(req.method, pathname);
  if (!match) {
    return sendJson(res, 404, { error: `No route for ${req.method} ${pathname}` });
  }

  try {
    await match.handler(req, res, match.params);
  } catch (err) {
    if (err instanceof HttpError) {
      sendJson(res, err.status, { error: err.message });
    } else {
      console.error(err);
      sendJson(res, 500, { error: 'Internal server error' });
    }
  }
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`HelpDesk API listening on http://localhost:${PORT}`);
});
