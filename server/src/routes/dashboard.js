const express = require('express');
const db = require('../db');
const { authenticate } = require('../auth');
const { wrap } = require('../http');
const { ASSET_TYPES, TYPE_KEYS } = require('../assetTypes');

const router = express.Router();
router.use(authenticate);

router.get(
  '/dashboard',
  wrap(async (req, res) => {
    const loc = req.query.location_id ? Number(req.query.location_id) : null;
    const p = [loc];
    const locFilter = '($1::int IS NULL OR a.location_id=$1)';
    const wsLocFilter = '($1::int IS NULL OR w.location_id=$1)';

    const [totals, wsStats, byLocation, byType, tickets, lastAudit] = await Promise.all([
      db.query(
        `SELECT COUNT(*)::int AS assets,
           COUNT(*) FILTER (WHERE a.status='New')::int AS new,
           COUNT(*) FILTER (WHERE a.status='Up Running')::int AS up_running,
           COUNT(*) FILTER (WHERE a.status='Broken')::int AS broken,
           COUNT(*) FILTER (WHERE a.status='Repaired')::int AS repaired,
           COUNT(*) FILTER (WHERE a.status='Replaced')::int AS replaced
         FROM assets a
         WHERE a.is_active AND ${locFilter}`,
        p
      ),
      db.query(
        `SELECT COUNT(*)::int AS workstations,
           COUNT(*) FILTER (WHERE (SELECT COUNT(DISTINCT a.asset_type) FROM assets a
             WHERE a.workstation_id=w.id AND a.is_active AND a.status <> 'Replaced') < $2)::int AS incomplete
         FROM workstations w WHERE w.is_active AND ${wsLocFilter}`,
        [loc, TYPE_KEYS.length]
      ),
      db.query(
        `SELECT l.id, l.code, l.name,
           (SELECT COUNT(*)::int FROM workstations w WHERE w.location_id=l.id AND w.is_active) AS workstations,
           (SELECT COUNT(*)::int FROM assets a WHERE a.location_id=l.id AND a.is_active) AS assets,
           (SELECT COUNT(*)::int FROM assets a WHERE a.location_id=l.id AND a.is_active AND a.status='Broken') AS broken
         FROM locations l
         WHERE l.is_active AND ($1::int IS NULL OR l.id=$1)
         ORDER BY l.code`,
        p
      ),
      db.query(
        `SELECT a.asset_type, COUNT(*)::int AS count
         FROM assets a
         WHERE a.is_active AND ${locFilter} GROUP BY a.asset_type`,
        p
      ),
      db.query(
        `SELECT COUNT(*)::int AS open FROM tickets t JOIN assets a ON a.id=t.asset_id
         WHERE t.status='Open' AND a.is_active AND ${locFilter}`,
        p
      ),
      db.query(
        `SELECT s.id, s.status, s.closed_at, l.code AS location_code
         FROM audit_sessions s JOIN locations l ON l.id=s.location_id
         WHERE ($1::int IS NULL OR s.location_id=$1) ORDER BY s.started_at DESC LIMIT 1`,
        p
      ),
    ]);

    res.json({
      ...totals.rows[0],
      ...wsStats.rows[0],
      open_tickets: tickets.rows[0].open,
      by_location: byLocation.rows,
      by_type: TYPE_KEYS.map((k) => ({
        type: k,
        name: ASSET_TYPES[k].name,
        count: (byType.rows.find((r) => r.asset_type === k) || { count: 0 }).count,
      })),
      last_audit: lastAudit.rows[0] || null,
    });
  })
);

module.exports = router;
