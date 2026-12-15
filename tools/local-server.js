const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 3000;
const HOST = '127.0.0.1';
const MAX_BODY_BYTES = 12 * 1024 * 1024;
const ADMIN_HASH = 'bd34da86dbe586ca8e9a46136ef7319c59ebeb7fb8fca5fac030c4da463aecd5';
const ALLOWED_FOLDERS = new Set(['brand', 'landing', 'products', 'combos']);
const REMINDERS_FILE = path.join(ROOT, 'data', 'reminders.json');
const STATE_JSON_FILE = path.join(ROOT, 'data', 'state.json');
const DEFAULT_STATE_JS_FILE = path.join(ROOT, 'data', 'default-state.js');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function isAuthorized(req) {
  const token = String(req.headers['x-admin-auth'] || '').toLowerCase();
  if (token.length !== ADMIN_HASH.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(ADMIN_HASH));
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', chunk => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeName(name) {
  const clean = String(name || 'image')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return clean || 'image';
}

function removeOtherVariants(dir, baseName, keepExt) {
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    if (ext === keepExt) continue;
    const candidate = path.join(dir, `${baseName}.${ext}`);
    if (fs.existsSync(candidate)) fs.unlinkSync(candidate);
  }
}

function readReminders() {
  try {
    if (!fs.existsSync(REMINDERS_FILE)) return [];
    const data = JSON.parse(fs.readFileSync(REMINDERS_FILE, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch (err) {
    return [];
  }
}

function writeReminders(list) {
  fs.mkdirSync(path.dirname(REMINDERS_FILE), { recursive: true });
  fs.writeFileSync(REMINDERS_FILE, JSON.stringify(list, null, 2), 'utf8');
}

function handleGetState(res) {
  try {
    if (!fs.existsSync(STATE_JSON_FILE)) return sendJson(res, 200, { ok: false, configured: true });
    const state = JSON.parse(fs.readFileSync(STATE_JSON_FILE, 'utf8'));
    return sendJson(res, 200, { ok: true, configured: true, state });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message });
  }
}

async function handleUpload(req, res) {
  if (!isAuthorized(req)) return sendJson(res, 401, { error: 'Unauthorized' });
  const body = await readJsonBody(req);
  const folder = String(body.folder || '');
  if (!ALLOWED_FOLDERS.has(folder)) return sendJson(res, 400, { error: 'Invalid folder' });

  const match = String(body.dataUrl || '').match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return sendJson(res, 400, { error: 'Invalid image payload' });

  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const baseName = sanitizeName(body.name);
  const targetDir = path.join(ROOT, 'images', folder);
  fs.mkdirSync(targetDir, { recursive: true });
  removeOtherVariants(targetDir, baseName, ext);

  const fileName = `${baseName}.${ext}`;
  const targetPath = path.join(targetDir, fileName);
  fs.writeFileSync(targetPath, Buffer.from(match[2], 'base64'));

  const relPath = `images/${folder}/${fileName}?v=${Date.now()}`;
  return sendJson(res, 200, { ok: true, path: relPath });
}

async function handleSaveState(req, res) {
  if (!isAuthorized(req)) return sendJson(res, 401, { error: 'Unauthorized' });
  const state = await readJsonBody(req);
  if (!state || !state.shop || !Array.isArray(state.cats) || !Array.isArray(state.products)) {
    return sendJson(res, 400, { error: 'Invalid state object' });
  }

  const pal = Array.isArray(state._pal) ? state._pal : [
    ['Coral', '#e8668a'],
    ['Mint', '#7fcf95'],
    ['Sky', '#8dbfe8'],
    ['Navy', '#243b6e']
  ];
  const cleanState = { ...state };
  delete cleanState._pal;

  fs.writeFileSync(STATE_JSON_FILE, JSON.stringify(cleanState, null, 2) + '\n', 'utf8');
  const content =
    'window.STALL_BASE_STATE = ' + JSON.stringify(cleanState, null, 2) + ';\n\n' +
    'window.STALL_PAL = ' + JSON.stringify(pal, null, 2) + ';\n';
  fs.writeFileSync(DEFAULT_STATE_JS_FILE, content, 'utf8');
  return sendJson(res, 200, { ok: true });
}

function handleGetImg(reqUrl, res) {
  const rawPath = String(reqUrl.searchParams.get('p') || '');
  const match = rawPath.match(/^images\/(brand|landing|products|combos)\/([a-z0-9-_]+)\.(png|jpg|jpeg|webp)$/i);
  if (!match) {
    res.writeHead(400);
    return res.end('Invalid image path');
  }
  const filePath = path.join(ROOT, rawPath);
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    return res.end('Not found');
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store'
  });
  fs.createReadStream(filePath).pipe(res);
}

async function handleAddReminder(req, res) {
  const body = await readJsonBody(req);
  const phone = String(body.phone || '').replace(/[^\d+]/g, '').trim();
  const productId = Number(body.productId);
  const productName = String(body.productName || '').trim();
  if (!phone || !productId || !productName) {
    return sendJson(res, 400, { error: 'Phone and product required' });
  }

  const list = readReminders();
  const existing = list.find(r => Number(r.productId) === productId && r.phone === phone);
  if (existing) {
    existing.updatedAt = Date.now();
  } else {
    list.push({
      id: `${productId}-${Date.now()}`,
      productId,
      productName,
      phone,
      createdAt: Date.now()
    });
  }
  writeReminders(list);
  return sendJson(res, 200, { ok: true, reminders: list });
}

function handleGetReminders(req, res) {
  if (!isAuthorized(req)) return sendJson(res, 401, { error: 'Unauthorized' });
  return sendJson(res, 200, { ok: true, reminders: readReminders() });
}

function handleDeleteReminder(req, res, id) {
  if (!isAuthorized(req)) return sendJson(res, 401, { error: 'Unauthorized' });
  const next = readReminders().filter(r => r.id !== id);
  writeReminders(next);
  return sendJson(res, 200, { ok: true, reminders: next });
}

function serveStatic(req, res, urlPath) {
  const safePath = path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(ROOT, safePath === '/' || safePath === '\\' ? 'index.html' : safePath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    return res.end('Not found');
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store'
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url, `http://${HOST}:${PORT}`);
  const p = reqUrl.pathname;
  try {
    if (req.method === 'GET' && (p === '/api/status' || p === '/__local/status')) {
      return sendJson(res, 200, { ok: true, mode: 'local', configured: true });
    }
    if (req.method === 'GET' && p === '/api/state') {
      return handleGetState(res);
    }
    if (req.method === 'POST' && (p === '/api/state' || p === '/__local/save')) {
      return await handleSaveState(req, res);
    }
    if (req.method === 'POST' && (p === '/api/upload' || p === '/__local/upload')) {
      return await handleUpload(req, res);
    }
    if (req.method === 'GET' && p === '/api/img') {
      return handleGetImg(reqUrl, res);
    }
    if (req.method === 'GET' && (p === '/api/reminders' || p === '/__local/reminders')) {
      return handleGetReminders(req, res);
    }
    if (req.method === 'POST' && (p === '/api/reminders' || p === '/__local/reminders')) {
      return await handleAddReminder(req, res);
    }
    if (req.method === 'DELETE' && (p.startsWith('/api/reminders/') || p.startsWith('/__local/reminders/'))) {
      const prefix = p.startsWith('/api/reminders/') ? '/api/reminders/' : '/__local/reminders/';
      const id = decodeURIComponent(p.slice(prefix.length));
      return handleDeleteReminder(req, res, id);
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      return serveStatic(req, res, p);
    }
    res.writeHead(405);
    res.end('Method not allowed');
  } catch (err) {
    sendJson(res, 500, { error: err.message || 'Server error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`The Trinket Theory project server running at http://${HOST}:${PORT}`);
});
