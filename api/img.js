const { isConfigured, getFileRaw } = require('../lib/github');

const MIME_MAP = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp'
};

module.exports = async (req, res) => {
  const q = req.query || Object.fromEntries(new URL(req.url, 'http://localhost').searchParams);
  const rawPath = String(q.p || '');
  const match = rawPath.match(/^images\/(brand|landing|products|combos)\/([a-z0-9-_]+)\.(png|jpg|jpeg|webp)$/i);
  if (!match) return res.status(400).send('Invalid image path');
  if (!isConfigured()) return res.status(404).send('Not configured');

  try {
    const buf = await getFileRaw(rawPath);
    if (!buf) return res.status(404).send('Not found');
    const ext = match[3].toLowerCase();
    res.setHeader('Content-Type', MIME_MAP[ext] || 'application/octet-stream');
    res.setHeader('Cache-Control', q.v ? 'public, max-age=31536000, immutable' : 'no-store');
    return res.status(200).send(buf);
  } catch (err) {
    return res.status(500).send('Error reading image');
  }
};
