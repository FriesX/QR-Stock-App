const jwt = require('jsonwebtoken');
const config = require('./config');
const db = require('./db');

const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

/** Verifies the Bearer token and loads the (still active) user. */
async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const { rows } = await db.query(
      'SELECT id, username, full_name, role FROM users WHERE id=$1 AND is_active',
      [payload.sub]
    );
    if (!rows[0]) return res.status(401).json({ error: 'Account not found or disabled' });
    req.user = rows[0];
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    next(err);
  }
}

/** Restrict a route to the given roles (server-side RBAC). */
const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Forbidden' });

module.exports = { signToken, authenticate, requireRole };
