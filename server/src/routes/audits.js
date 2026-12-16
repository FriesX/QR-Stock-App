const express = require('express');
const ExcelJS = require('exceljs');
const db = require('../db');
const { authenticate, requireRole } = require('../auth');
const { wrap, badRequest, notFound, conflict } = require('../http');
const { classifyScan } = require('../auditLogic');
const { ASSET_TYPES } = require('../assetTypes');

const router = express.Router();
router.use(authenticate);
const admin = requireRole('ADMIN');
const staff = requireRole('ADMIN', 'TECHNICIAN'); // Users have no access to audit/scan

const RESULTS = ['MATCHED', 'UNKNOWN', 'MISMATCH_LOC', 'DUPLICATE', 'MISSING'];

async function getSession(id) {
  const { rows } = await db.query(
    `SELECT s.*, l.code AS location_code, l.name AS location_name, u.full_name AS started_by_name
     FROM audit_sessions s JOIN locations l ON l.id=s.location_id LEFT JOIN users u ON u.id=s.started_by
     WHERE s.id=$1`,
    [id]
  );
  if (!rows[0]) throw notFound('Audit session not found');
  return rows[0];
}

const expectedCount = async (locationId) =>
  (
    await db.query(
      `SELECT COUNT(*)::int AS n FROM assets a
       WHERE a.is_active AND a.location_id=$1`,
      [locationId]
    )
  ).rows[0].n;

router.get(
  '/audits',
  staff,
  wrap(async (_req, res) => {
    const { rows } = await db.query(
      `SELECT s.id, s.status, s.started_at, s.closed_at, l.code AS location_code, l.name AS location_name,
         u.full_name AS started_by_name,
         COALESCE(jsonb_object_agg(r.result, r.n) FILTER (WHERE r.result IS NOT NULL), '{}') AS counts
       FROM audit_sessions s JOIN locations l ON l.id=s.location_id LEFT JOIN users u ON u.id=s.started_by
       LEFT JOIN (SELECT session_id, result, COUNT(*)::int AS n FROM audit_scans GROUP BY 1,2) r ON r.session_id=s.id
       GROUP BY s.id, l.id, u.id ORDER BY s.started_at DESC`
    );
    res.json(rows);
  })
);

router.post(
  '/audits',
  admin,
  wrap(async (req, res) => {
    const { location_id } = req.body || {};
    if (!location_id) throw badRequest('Location is required');
    const loc = await db.query('SELECT id FROM locations WHERE id=$1 AND is_active', [location_id]);
    if (!loc.rows[0]) throw badRequest('Location not found');
    const open = await db.query(
      "SELECT id FROM audit_sessions WHERE location_id=$1 AND status='In Progress'",
      [location_id]
    );
    if (open.rows[0]) return res.status(200).json(open.rows[0]);
    const { rows } = await db.query(
      'INSERT INTO audit_sessions (location_id, started_by) VALUES ($1,$2) RETURNING id',
      [location_id, req.user.id]
    );
    res.status(201).json(rows[0]);
  })
);

router.get(
  '/audits/:id',
  staff,
  wrap(async (req, res) => {
    const session = await getSession(req.params.id);
    const [scans, expected] = await Promise.all([
      db.query(
        `SELECT sc.id, sc.scanned_code, sc.result, sc.scanned_at, a.id AS asset_id, a.asset_type,
           a.serial_number, w.code AS workstation_code, l.code AS asset_location_code, u.full_name AS scanned_by_name
         FROM audit_scans sc LEFT JOIN assets a ON a.id=sc.asset_id
         LEFT JOIN workstations w ON w.id=a.workstation_id LEFT JOIN locations l ON l.id=w.location_id
         LEFT JOIN users u ON u.id=sc.scanned_by
         WHERE sc.session_id=$1 ORDER BY sc.scanned_at DESC, sc.id DESC`,
        [session.id]
      ),
      expectedCount(session.location_id),
    ]);
    const counts = Object.fromEntries(RESULTS.map((r) => [r, 0]));
    scans.rows.forEach((s) => counts[s.result]++);
    res.json({ ...session, expected, counts, scans: scans.rows });
  })
);

// Scan an asset code (from a keyboard-wedge scanner, camera or manual entry).
router.post(
  '/audits/:id/scan',
  staff,
  wrap(async (req, res) => {
    const code = String((req.body && req.body.code) || '').trim().toUpperCase();
    if (!code) throw badRequest('Code is required');
    const session = await getSession(req.params.id);
    if (session.status !== 'In Progress') throw conflict('This audit session is already completed');

    const result = await db.tx(async (c) => {
      // serialise scans of the same session so DUPLICATE detection is race-free
      await c.query('SELECT id FROM audit_sessions WHERE id=$1 FOR UPDATE', [session.id]);
      const a = await c.query(
        `SELECT a.id, a.asset_code, a.asset_type, a.serial_number, a.status, a.workstation_id,
           a.location_id, w.code AS workstation_code, l.code AS location_code
         FROM assets a JOIN locations l ON l.id=a.location_id LEFT JOIN workstations w ON w.id=a.workstation_id
         WHERE a.asset_code=$1 AND a.is_active`,
        [code]
      );
      const asset = a.rows[0] || null;
      let bundle = [];
      if (asset && asset.workstation_id) {
        const b = await c.query(
          `SELECT id, asset_code, asset_type, status, serial_number
           FROM assets WHERE workstation_id=$1 AND is_active ORDER BY asset_type, asset_code`,
          [asset.workstation_id]
        );
        bundle = b.rows;
      }
      const prior = await c.query(
        "SELECT 1 FROM audit_scans WHERE session_id=$1 AND scanned_code=$2 AND result <> 'DUPLICATE' AND result <> 'MISSING' LIMIT 1",
        [session.id, code]
      );
      const outcome = classifyScan(asset, session.location_id, prior.rowCount > 0);
      const ins = await c.query(
        `INSERT INTO audit_scans (session_id, scanned_code, asset_id, result, scanned_by)
         VALUES ($1,$2,$3,$4,$5) RETURNING id, scanned_at`,
        [session.id, code, asset ? asset.id : null, outcome, req.user.id]
      );
      return { result: outcome, scan: ins.rows[0], asset, bundle };
    });
    res.json({
      ...result,
      bundle: result.bundle || [],
      asset: result.asset && { ...result.asset, type_name: ASSET_TYPES[result.asset.asset_type].name },
    });
  })
);

// Close the session; assets of the location that were never matched become MISSING.
router.post(
  '/audits/:id/close',
  admin,
  wrap(async (req, res) => {
    const session = await getSession(req.params.id);
    if (session.status !== 'In Progress') throw conflict('This audit session is already completed');
    const missing = await db.tx(async (c) => {
      const ins = await c.query(
        `INSERT INTO audit_scans (session_id, scanned_code, asset_id, result, scanned_by)
         SELECT $1::int, a.asset_code, a.id, 'MISSING', $2::int
         FROM assets a
         WHERE a.is_active AND a.location_id=$3
           AND NOT EXISTS (SELECT 1 FROM audit_scans s WHERE s.session_id=$1 AND s.asset_id=a.id AND s.result='MATCHED')`,
        [session.id, req.user.id, session.location_id]
      );
      await c.query("UPDATE audit_sessions SET status='Completed', closed_at=now() WHERE id=$1", [
        session.id,
      ]);
      return ins.rowCount;
    });
    res.json({ missing });
  })
);

// Excel export for completed sessions (ExcelJS).
router.get(
  '/audits/:id/export',
  staff,
  wrap(async (req, res) => {
    const session = await getSession(req.params.id);
    if (session.status !== 'Completed') throw conflict('Only completed audit sessions can be exported');
    const { rows } = await db.query(
      `SELECT sc.scanned_code, sc.result, sc.scanned_at, a.asset_type, a.serial_number,
         w.code AS workstation_code, l.code AS asset_location_code, u.full_name AS scanned_by_name
       FROM audit_scans sc LEFT JOIN assets a ON a.id=sc.asset_id
       LEFT JOIN locations l ON l.id=a.location_id
       LEFT JOIN workstations w ON w.id=a.workstation_id
       LEFT JOIN users u ON u.id=sc.scanned_by
       WHERE sc.session_id=$1 ORDER BY sc.result, sc.scanned_code`,
      [session.id]
    );

    const wb = new ExcelJS.Workbook();
    wb.creator = 'QR Stock App';
    const summary = wb.addWorksheet('Summary');
    const counts = Object.fromEntries(RESULTS.map((r) => [r, 0]));
    rows.forEach((r) => counts[r.result]++);
    summary.columns = [{ width: 24 }, { width: 28 }];
    [
      ['Audit session', `#${session.id}`],
      ['Location', `${session.location_code} - ${session.location_name}`],
      ['Started by', session.started_by_name || '-'],
      ['Started at', session.started_at.toISOString()],
      ['Closed at', session.closed_at.toISOString()],
      [],
      ...RESULTS.map((r) => [r, counts[r]]),
    ].forEach((r) => summary.addRow(r));
    summary.getColumn(1).font = { bold: true };

    const ws = wb.addWorksheet('Results');
    ws.columns = [
      { header: 'Asset ID', key: 'code', width: 18 },
      { header: 'Type', key: 'type', width: 12 },
      { header: 'Serial Number', key: 'serial', width: 22 },
      { header: 'Workstation', key: 'ws', width: 14 },
      { header: 'Registered Location', key: 'loc', width: 20 },
      { header: 'Result', key: 'result', width: 16 },
      { header: 'Scanned At', key: 'at', width: 22 },
      { header: 'Scanned By', key: 'by', width: 20 },
    ];
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };
    const colors = { MATCHED: 'FFD1FAE5', UNKNOWN: 'FFFECACA', MISMATCH_LOC: 'FFFEF3C7', DUPLICATE: 'FFE5E7EB', MISSING: 'FFD1D5DB' };
    rows.forEach((r) => {
      const row = ws.addRow({
        code: r.scanned_code,
        type: r.asset_type ? ASSET_TYPES[r.asset_type].name : '',
        serial: r.serial_number || '',
        ws: r.workstation_code || '',
        loc: r.asset_location_code || '',
        result: r.result,
        at: r.result === 'MISSING' ? '' : r.scanned_at.toISOString(),
        by: r.result === 'MISSING' ? '' : r.scanned_by_name || '',
      });
      row.getCell('result').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors[r.result] } };
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="audit-${session.location_code}-${session.id}.xlsx"`
    );
    await wb.xlsx.write(res);
    res.end();
  })
);

router.delete(
  '/audits/:id',
  admin,
  wrap(async (req, res) => {
    const { rowCount } = await db.query('DELETE FROM audit_sessions WHERE id=$1', [req.params.id]);
    if (!rowCount) throw notFound('Audit session not found');
    res.status(204).end();
  })
);

module.exports = router;
