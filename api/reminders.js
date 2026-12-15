module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, localOnly: true, reminders: [] });
  }
  if (req.method === 'POST' || req.method === 'DELETE') {
    return res.status(200).json({ ok: true, localOnly: true });
  }
  return res.status(405).json({ error: 'Method not allowed' });
};
