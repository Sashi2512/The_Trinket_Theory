const {
  ALLOWED_FOLDERS,
  isConfigured,
  isAuthorized,
  sanitizeName,
  putFile,
  deleteFileIfExists,
  readJsonBody
} = require('../lib/github');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (!isConfigured()) {
    return res.status(503).json({ error: 'GITHUB_TOKEN not configured on Vercel' });
  }

  try {
    const body = await readJsonBody(req);
    const folder = String(body.folder || '');
    if (!ALLOWED_FOLDERS.has(folder)) return res.status(400).json({ error: 'Invalid folder' });

    const match = String(body.dataUrl || '').match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return res.status(400).json({ error: 'Invalid image payload' });

    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const baseName = sanitizeName(body.name);
    const fileName = `${baseName}.${ext}`;
    const targetPath = `images/${folder}/${fileName}`;

    for (const oldExt of ['png', 'jpg', 'jpeg', 'webp']) {
      if (oldExt !== ext) {
        await deleteFileIfExists(`images/${folder}/${baseName}.${oldExt}`, `Replace ${baseName} image`);
      }
    }

    const buf = Buffer.from(match[2], 'base64');
    await putFile(targetPath, buf, `Upload ${targetPath} via Admin`);

    return res.status(200).json({ ok: true, path: `${targetPath}?v=${Date.now()}` });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Upload failed' });
  }
};
