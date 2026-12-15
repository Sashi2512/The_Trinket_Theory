const { getConfig, verifyTokenAccess } = require('../lib/github');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const { owner, repo, branch } = getConfig();
  try {
    const check = await verifyTokenAccess();
    res.status(200).json({
      ok: true,
      mode: 'github',
      configured: check.configured,
      reason: check.reason || null,
      detail: check.detail || null,
      repo: `${owner}/${repo}`,
      branch
    });
  } catch (err) {
    res.status(200).json({
      ok: true,
      mode: 'github',
      configured: false,
      reason: 'github_check_error',
      detail: err.message || 'Could not reach GitHub API',
      repo: `${owner}/${repo}`,
      branch
    });
  }
};
