const crypto = require('crypto');

const ADMIN_HASH = 'bd34da86dbe586ca8e9a46136ef7319c59ebeb7fb8fca5fac030c4da463aecd5';
const OWNER = process.env.GITHUB_OWNER || 'Sashi2512';
const REPO = process.env.GITHUB_REPO || 'The_Trinket_Theory';
const BRANCH = process.env.GITHUB_BRANCH || 'main';
const TOKEN = process.env.GITHUB_TOKEN || '';

const ALLOWED_FOLDERS = new Set(['brand', 'landing', 'products', 'combos']);

function isConfigured() {
  return Boolean(TOKEN);
}

function isAuthorized(req) {
  const token = String(req.headers['x-admin-auth'] || '').toLowerCase();
  if (token.length !== ADMIN_HASH.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(ADMIN_HASH));
}

function encodeGitHubPath(filePath) {
  return String(filePath)
    .split('/')
    .map(part => encodeURIComponent(part))
    .join('/');
}

function sanitizeName(name) {
  const clean = String(name || 'image')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return clean || 'image';
}

function headers(accept = 'application/vnd.github+json') {
  const h = {
    Accept: accept,
    'User-Agent': 'The-Trinket-Theory-App',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (TOKEN) h.Authorization = `Bearer ${TOKEN}`;
  return h;
}

async function getFileMeta(filePath) {
  const url = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${encodeGitHubPath(filePath)}?ref=${encodeURIComponent(BRANCH)}`;
  const res = await fetch(url, { headers: headers(), cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub read error (${res.status})`);
  return await res.json();
}

async function getFileRaw(filePath) {
  const url = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${encodeGitHubPath(filePath)}?ref=${encodeURIComponent(BRANCH)}`;
  const res = await fetch(url, { headers: headers('application/vnd.github.raw'), cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub raw error (${res.status})`);
  const arr = await res.arrayBuffer();
  return Buffer.from(arr);
}

async function putFile(filePath, contentBufferOrText, message) {
  const url = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${encodeGitHubPath(filePath)}`;
  const contentB64 = Buffer.isBuffer(contentBufferOrText)
    ? contentBufferOrText.toString('base64')
    : Buffer.from(String(contentBufferOrText), 'utf8').toString('base64');

  for (let attempt = 0; attempt < 2; attempt++) {
    const existing = await getFileMeta(filePath);
    const body = {
      message,
      content: contentB64,
      branch: BRANCH,
      ...(existing && existing.sha ? { sha: existing.sha } : {})
    };
    const res = await fetch(url, {
      method: 'PUT',
      headers: { ...headers(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (res.status === 409 && attempt === 0) continue;
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`GitHub write error (${res.status}): ${txt.slice(0, 180)}`);
    }
    return await res.json();
  }
}

async function deleteFileIfExists(filePath, message) {
  const existing = await getFileMeta(filePath);
  if (!existing || !existing.sha) return;
  const url = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${encodeGitHubPath(filePath)}`;
  await fetch(url, {
    method: 'DELETE',
    headers: { ...headers(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sha: existing.sha, branch: BRANCH })
  }).catch(() => {});
}

async function readJsonBody(req, maxBytes = 4.2 * 1024 * 1024) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  return await new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', chunk => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

module.exports = {
  ADMIN_HASH,
  OWNER,
  REPO,
  BRANCH,
  ALLOWED_FOLDERS,
  isConfigured,
  isAuthorized,
  sanitizeName,
  getFileMeta,
  getFileRaw,
  putFile,
  deleteFileIfExists,
  readJsonBody
};
