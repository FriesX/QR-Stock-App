const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../auth');
const { wrap, badRequest, notFound, pgToHttp } = require('../http');
const { softDeleteSuffix, TYPE_KEYS } = require('../assetTypes');

const router = express.Router();
router.use(authenticate);
const admin = requireRole('ADMIN');

// ---------------- Locations
router.get(
  '/locations',
  wrap(async (_req, res) => {
    const { rows } = await db.query(
      `SELECT l.id, l.code, l.name,
         (SELECT COUNT(*)::int FROM workstations w WHERE w.location_id=l.id AND w.is_active) AS workstation_count
       FROM locations l WHERE l.is_active ORDER BY l.code`
    );
    res.json(rows);
  })
);

router.post(
  '/locations',
  admin,
  wrap(async (req, res) => {
    const { code, name } = req.body || {};
    if (!code || !name) throw badRequest('Code and name are required');
    try {
      const { rows } = await db.query(
        'INSERT INTO locations (code, name) VALUES ($1,$2) RETURNING id, code, name',
        [String(code).trim(), String(name).trim()]
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      throw pgToHttp(err);
    }
  })
);

router.put(
  '/locations/:id',
  admin,
  wrap(async (req, res) => {
    const { code, name } = req.body || {};
    try {
      const { rows } = await db.query(
        `UPDATE locations SET code=COALESCE($1,code), name=COALESCE($2,name)
         WHERE id=$3 AND is_active RETURNING id, code, name`,
        [code ? String(code).trim() : null, name ? String(name).trim() : null, req.params.id]
      );
      if (!rows[0]) throw notFound('Location not found');
      res.json(rows[0]);
    } catch (err) {
      throw pgToHttp(err);
    }
  })
);

// Soft delete cascades to workstations/assets of the location.
router.delete(
  '/locations/:id',
  admin,
  wrap(async (req, res) => {
    const sfx = softDeleteSuffix();
    const found = await db.tx(async (c) => {
      const loc = await c.query(
        'UPDATE locations SET is_active=FALSE, code=code||$1 WHERE id=$2 AND is_active RETURNING id',
        [sfx, req.params.id]
      );
      if (!loc.rowCount) return false;
      await c.query(
        `UPDATE assets SET is_active=FALSE, asset_code=asset_code||$1, serial_number=serial_number||$1
         WHERE is_active AND (location_id=$2 OR workstation_id IN (SELECT id FROM workstations WHERE location_id=$2))`,
        [sfx, req.params.id]
      );
      await c.query(
        'UPDATE workstations SET is_active=FALSE, code=code||$1 WHERE is_active AND location_id=$2',
        [sfx, req.params.id]
      );
      return true;
    });
    if (!found) throw notFound('Location not found');
    res.status(204).end();
  })
);

// ---------------- Workstations
router.get(
  '/workstations',
  wrap(async (req, res) => {
    const params = [];
    let where = 'w.is_active';
    if (req.query.location_id) {
      params.push(req.query.location_id);
      where += ` AND w.location_id=$${params.length}`;
    }
    const { rows } = await db.query(
      `SELECT w.id, w.code, w.location_id, l.code AS location_code, l.name AS location_name,
         COALESCE(array_agg(DISTINCT a.asset_type) FILTER (WHERE a.id IS NOT NULL AND a.status <> 'Replaced'), '{}') AS types,
         COUNT(a.id)::int AS asset_count
       FROM workstations w
       JOIN locations l ON l.id=w.location_id
       LEFT JOIN assets a ON a.workstation_id=w.id AND a.is_active
       WHERE ${where}
       GROUP BY w.id, l.id ORDER BY l.code, w.code`,
      params
    );
    res.json(
      rows.map((r) => ({
        ...r,
        missing_types: TYPE_KEYS.filter((t) => !r.types.includes(t)),
        complete: TYPE_KEYS.every((t) => r.types.includes(t)),
      }))
    );
  })
);

router.post(
  '/workstations',
  admin,
  wrap(async (req, res) => {
    const { location_id, code } = req.body || {};
    if (!location_id || !code) throw badRequest('Location and code are required');
    try {
      const { rows } = await db.query(
        `INSERT INTO workstations (location_id, code)
         SELECT id, $2::text FROM locations WHERE id=$1 AND is_active RETURNING id, code, location_id`,
        [location_id, String(code).trim()]
      );
      if (!rows[0]) throw badRequest('Location not found');
      res.status(201).json(rows[0]);
    } catch (err) {
      throw pgToHttp(err);
    }
  })
);

router.put(
  '/workstations/:id',
  admin,
  wrap(async (req, res) => {
    const { code, location_id } = req.body || {};
    try {
      const { rows } = await db.query(
        `UPDATE workstations SET code=COALESCE($1,code), location_id=COALESCE($2,location_id)
         WHERE id=$3 AND is_active RETURNING id, code, location_id`,
        [code ? String(code).trim() : null, location_id || null, req.params.id]
      );
      if (!rows[0]) throw notFound('Workstation not found');
      res.json(rows[0]);
    } catch (err) {
      throw pgToHttp(err);
    }
  })
);

router.delete(
  '/workstations/:id',
  admin,
  wrap(async (req, res) => {
    const sfx = softDeleteSuffix();
    const found = await db.tx(async (c) => {
      const ws = await c.query(
        'UPDATE workstations SET is_active=FALSE, code=code||$1 WHERE id=$2 AND is_active RETURNING id',
        [sfx, req.params.id]
      );
      if (!ws.rowCount) return false;
      await c.query(
        `UPDATE assets SET is_active=FALSE, asset_code=asset_code||$1, serial_number=serial_number||$1
         WHERE is_active AND workstation_id=$2`,
        [sfx, req.params.id]
      );
      return true;
    });
    if (!found) throw notFound('Workstation not found');
    res.status(204).end();
  })
);

module.exports = router;
