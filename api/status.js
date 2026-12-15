const { OWNER, REPO, BRANCH, isConfigured } = require('../lib/github');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    ok: true,
    mode: 'github',
    configured: isConfigured(),
    repo: `${OWNER}/${REPO}`,
    branch: BRANCH
  });
};
