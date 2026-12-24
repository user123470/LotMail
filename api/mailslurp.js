// Vercel Function: menerima /proxy/ms/* lewat rewrite di vercel.json.
const mailslurp = require('../lib/mailslurp');

module.exports = async (req, res) => {
  const path = '/' + [].concat(req.query.path || []).join('/');
  const { status, body } = await mailslurp(req.method, path);
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).end(body);
};
