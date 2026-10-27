const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken, authenticate, requireRole } = require('../auth');
const { wrap, badRequest, notFound, pgToHttp } = require('../http');
const { softDeleteSuffix } = require('../assetTypes');

const router = express.Router();
const ROLES = ['ADMIN', 'TECHNICIAN', 'USER'];

router.post(
  '/auth/login',
  wrap(async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) throw badRequest('Username and password are required');
    const { rows } = await db.query('SELECT * FROM users WHERE username=$1 AND is_active', [
      String(username).trim(),
    ]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(String(password), user.password_hash))) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    res.json({
      token: signToken(user),
      user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role },
    });
  })
);

router.get('/auth/me', authenticate, (req, res) => res.json({ user: req.user }));

// ---- User management (admin only)
const adminOnly = [authenticate, requireRole('ADMIN')];

router.get(
  '/users',
  adminOnly,
  wrap(async (_req, res) => {
    const { rows } = await db.query(
      'SELECT id, username, full_name, role, is_active, created_at FROM users WHERE is_active ORDER BY id'
    );
    res.json(rows);
  })
);

router.post(
  '/users',
  adminOnly,
  wrap(async (req, res) => {
    const { username, password, full_name, role } = req.body || {};
    if (!username || !password || !full_name) throw badRequest('Missing fields');
    if (!ROLES.includes(role)) throw badRequest('Invalid role');
    if (String(password).length < 6) throw badRequest('Password must be at least 6 characters');
    try {
      const hash = await bcrypt.hash(String(password), 10);
      const { rows } = await db.query(
        `INSERT INTO users (username, password_hash, full_name, role) VALUES ($1,$2,$3,$4)
         RETURNING id, username, full_name, role, is_active`,
        [String(username).trim(), hash, String(full_name).trim(), role]
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      throw pgToHttp(err);
    }
  })
);

router.put(
  '/users/:id',
  adminOnly,
  wrap(async (req, res) => {
    const { full_name, role, password } = req.body || {};
    if (role && !ROLES.includes(role)) throw badRequest('Invalid role');
    if (password && String(password).length < 6) throw badRequest('Password must be at least 6 characters');
    if (Number(req.params.id) === req.user.id && role && role !== 'ADMIN') {
      throw badRequest('You cannot demote your own account');
    }
    const hash = password ? await bcrypt.hash(String(password), 10) : null;
    const { rows } = await db.query(
      `UPDATE users SET full_name=COALESCE($1, full_name), role=COALESCE($2, role),
         password_hash=COALESCE($3, password_hash)
       WHERE id=$4 AND is_active RETURNING id, username, full_name, role, is_active`,
      [full_name || null, role || null, hash, req.params.id]
    );
    if (!rows[0]) throw notFound('User not found');
    res.json(rows[0]);
  })
);

// Soft delete: deactivate and suffix the username so it can be reused.
router.delete(
  '/users/:id',
  adminOnly,
  wrap(async (req, res) => {
    if (Number(req.params.id) === req.user.id) throw badRequest('You cannot delete your own account');
    const { rowCount } = await db.query(
      "UPDATE users SET is_active=FALSE, username = username || $1 WHERE id=$2 AND is_active",
      [softDeleteSuffix(), req.params.id]
    );
    if (!rowCount) throw notFound('User not found');
    res.status(204).end();
  })
);

module.exports = router;
