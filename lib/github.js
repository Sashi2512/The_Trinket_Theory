const crypto = require('crypto');

const ADMIN_HASH = 'bd34da86dbe586ca8e9a46136ef7319c59ebeb7fb8fca5fac030c4da463aecd5';
const ALLOWED_FOLDERS = new Set(['brand', 'landing', 'products', 'combos']);

function getConfig() {
  const owner = (process.env.GITHUB_OWNER || 'Sashi2512').trim();
  const repo = (process.env.GITHUB_REPO || 'The_Trinket_Theory').trim();
  const branch = (process.env.GITHUB_BRANCH || 'main').trim();
  const token = (process.env.GITHUB_TOKEN || '').trim().replace(/^["']|["']$/g, '');
  return { owner, repo, branch, token };
}

function isConfigured() {
  return Boolean(getConfig().token);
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
  const { token } = getConfig();
  const h = {
    Accept: accept,
    'User-Agent': 'The-Trinket-Theory-App',
    'X-GitHub-Api-Version': '2022-11-28',
    'Cache-Control': 'no-cache'
  };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function verifyTokenAccess() {
  const { owner, repo, token } = getConfig();
  if (!token) return { configured: false, reason: 'missing_token' };
  const url = `https://api.github.com/repos/${owner}/${repo}`;
  const res = await fetch(url, { headers: headers() });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return {
      configured: false,
      reason: 'github_auth_error',
      detail: `GitHub returned ${res.status}: ${body.message || 'Check token permissions'}`
    };
  }
  const data = await res.json().catch(() => ({}));
  if (data.permissions && data.permissions.push === false) {
    return {
      configured: false,
      reason: 'github_readonly',
      detail: 'Token is read-only. Grant "Contents: Read and write" permission on the repository.'
    };
  }
  return { configured: true };
}

async function getFileMeta(filePath) {
  const { owner, repo, branch } = getConfig();
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeGitHubPath(filePath)}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: headers() });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub read error (${res.status})`);
  return await res.json();
}

async function getFileRaw(filePath) {
  const { owner, repo, branch } = getConfig();
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeGitHubPath(filePath)}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: headers('application/vnd.github.raw') });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub raw error (${res.status})`);
  const arr = await res.arrayBuffer();
  return Buffer.from(arr);
}

async function putFile(filePath, contentBufferOrText, message) {
  const { owner, repo, branch } = getConfig();
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeGitHubPath(filePath)}`;
  const contentB64 = Buffer.isBuffer(contentBufferOrText)
    ? contentBufferOrText.toString('base64')
    : Buffer.from(String(contentBufferOrText), 'utf8').toString('base64');

  for (let attempt = 0; attempt < 2; attempt++) {
    const existing = await getFileMeta(filePath);
    const body = {
      message,
      content: contentB64,
      branch,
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
  const { owner, repo, branch } = getConfig();
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(filePath).replace(/%2F/g, '/')}`;
  await fetch(url, {
    method: 'DELETE',
    headers: { ...headers(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sha: existing.sha, branch })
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
  ALLOWED_FOLDERS,
  getConfig,
  isConfigured,
  verifyTokenAccess,
  isAuthorized,
  sanitizeName,
  getFileMeta,
  getFileRaw,
  putFile,
  deleteFileIfExists,
  readJsonBody
};
