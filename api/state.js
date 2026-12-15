const {
  isConfigured,
  isAuthorized,
  getFileRaw,
  putFile,
  readJsonBody
} = require('../lib/github');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    if (!isConfigured()) {
      return res.status(200).json({ ok: false, configured: false });
    }
    try {
      const buf = await getFileRaw('data/state.json');
      if (!buf) return res.status(200).json({ ok: false, configured: true });
      const state = JSON.parse(buf.toString('utf8'));
      return res.status(200).json({ ok: true, configured: true, state });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  }

  if (req.method === 'POST') {
    if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized' });
    if (!isConfigured()) {
      return res.status(503).json({ error: 'GITHUB_TOKEN not configured on Vercel' });
    }
    try {
      const state = await readJsonBody(req);
      if (!state || !state.shop || !Array.isArray(state.cats) || !Array.isArray(state.products)) {
        return res.status(400).json({ error: 'Invalid state object' });
      }
      const cleanState = { ...state };
      delete cleanState._pal;
      await putFile('data/state.json', JSON.stringify(cleanState, null, 2) + '\n', 'Update store catalog via Admin');
      return res.status(200).json({ ok: true });
    } catch (err) {
      return res.status(500).json({ error: err.message || 'Save failed' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
