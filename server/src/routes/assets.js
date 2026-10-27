const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../auth');
const { wrap, badRequest, notFound, pgToHttp, logEvent } = require('../http');
const {
  ASSET_TYPES,
  TYPE_KEYS,
  STATUSES,
  formatAssetCode,
  parseAssetCode,
  softDeleteSuffix,
} = require('../assetTypes');

const router = express.Router();
router.use(authenticate);
const admin = requireRole('ADMIN');
const staff = requireRole('ADMIN', 'TECHNICIAN');

const BASE_SELECT = `
  SELECT a.id, a.asset_code, a.asset_type, a.serial_number, a.status, a.replaced_by_id,
         a.location_id, a.workstation_id, w.code AS workstation_code, l.code AS location_code,
         l.name AS location_name, a.created_at
  FROM assets a
  JOIN locations l ON l.id=a.location_id
  LEFT JOIN workstations w ON w.id=a.workstation_id`;

router.get('/asset-types', (_req, res) =>
  res.json(TYPE_KEYS.map((key) => ({ key, ...ASSET_TYPES[key] })))
);

router.get(
  '/assets',
  wrap(async (req, res) => {
    const { location_id, workstation_id, type, status, q } = req.query;
    const params = [];
    const where = ['a.is_active'];
    const add = (sql, v) => {
      params.push(v);
      where.push(sql.replace(/\?/g, '$' + params.length));
    };
    if (location_id) add('a.location_id=?', location_id);
    if (workstation_id) add('a.workstation_id=?', workstation_id);
    if (type) add('a.asset_type=?', type);
    if (status) add('a.status=?', status);
    if (q) add('(a.asset_code ILIKE ? OR a.serial_number ILIKE ?)', `%${q}%`);
    const sql = `${BASE_SELECT} WHERE ${where.join(' AND ')} ORDER BY l.code, COALESCE(w.code, ''), a.asset_type, a.asset_code`;
    const { rows } = await db.query(sql, params);
    res.json(rows);
  })
);

router.get(
  '/assets/:id',
  wrap(async (req, res) => {
    const { rows } = await db.query(`${BASE_SELECT} WHERE a.id=$1 AND a.is_active`, [req.params.id]);
    const asset = rows[0];
    if (!asset) throw notFound('Asset not found');
    const [history, tickets, replacement, replaces, peripherals] = await Promise.all([
      db.query(
        `SELECT h.id, h.event, h.detail, h.created_at, u.full_name AS user_name
         FROM asset_history h LEFT JOIN users u ON u.id=h.user_id
         WHERE h.asset_id=$1 ORDER BY h.created_at DESC, h.id DESC`,
        [asset.id]
      ),
      db.query(
        `SELECT t.id, t.issue_notes, t.resolution, t.status, t.created_at, t.resolved_at, u.full_name AS created_by_name,
           COALESCE((SELECT json_agg(json_build_object('id', x.id, 'original_name', x.original_name,
             'mime_type', x.mime_type, 'size_bytes', x.size_bytes) ORDER BY x.id)
             FROM ticket_attachments x WHERE x.ticket_id=t.id), '[]') AS attachments
         FROM tickets t LEFT JOIN users u ON u.id=t.created_by
         WHERE t.asset_id=$1 ORDER BY t.created_at DESC`,
        [asset.id]
      ),
      asset.replaced_by_id
        ? db.query('SELECT id, asset_code FROM assets WHERE id=$1', [asset.replaced_by_id])
        : { rows: [] },
      db.query('SELECT id, asset_code FROM assets WHERE replaced_by_id=$1', [asset.id]),
      asset.workstation_id
        ? db.query(
            `SELECT a.id, a.asset_code, a.asset_type, a.serial_number, a.status, a.replaced_by_id,
                    (SELECT COUNT(*)::int FROM tickets t WHERE t.asset_id=a.id AND t.status='Open') AS open_tickets_count
             FROM assets a
             WHERE a.workstation_id=$1 AND a.id <> $2 AND a.is_active
             ORDER BY a.asset_type, a.asset_code`,
            [asset.workstation_id, asset.id]
          )
        : { rows: [] },
    ]);
    res.json({
      ...asset,
      replaced_by: replacement.rows[0] || null,
      replaces: replaces.rows,
      history: history.rows,
      tickets: tickets.rows,
      peripherals: peripherals.rows,
    });
  })
);

async function createAsset(c, userId, { asset_type, serial_number, location_id, workstation_id, asset_code, status }) {
  if (!TYPE_KEYS.includes(asset_type)) throw badRequest('Invalid asset type');
  if (!serial_number || !String(serial_number).trim()) throw badRequest('Serial number is required');
  if (status && !STATUSES.includes(status)) throw badRequest(`Status must be one of: ${STATUSES.join(', ')}`);

  let targetLocationId = location_id;
  if (workstation_id) {
    const ws = await c.query('SELECT id, location_id FROM workstations WHERE id=$1 AND is_active', [workstation_id]);
    if (!ws.rows[0]) throw badRequest('Workstation not found');
    targetLocationId = ws.rows[0].location_id;
  } else if (!targetLocationId) {
    const storage = await c.query("SELECT id FROM locations WHERE code='STORAGE' AND is_active");
    if (storage.rows[0]) targetLocationId = storage.rows[0].id;
    else throw badRequest('Location is required when workstation is not set');
  }

  const loc = await c.query('SELECT id FROM locations WHERE id=$1 AND is_active', [targetLocationId]);
  if (!loc.rows[0]) throw badRequest('Location not found');

  let seq;
  let code;
  if (asset_code && String(asset_code).trim()) {
    const parsed = parseAssetCode(asset_code);
    if (!parsed) throw badRequest('Asset ID must look like COM-DL-0528');
    if (parsed.type !== asset_type) throw badRequest('Asset ID prefix does not match the asset type');
    seq = parsed.seq;
    code = String(asset_code).trim().toUpperCase();
  } else {
    const r = await c.query('SELECT COALESCE(MAX(seq),0)+1 AS next FROM assets WHERE asset_type=$1', [
      asset_type,
    ]);
    seq = r.rows[0].next;
    code = formatAssetCode(asset_type, seq);
  }
  const { rows } = await c.query(
    `INSERT INTO assets (asset_code, asset_type, seq, serial_number, location_id, workstation_id, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, asset_code`,
    [code, asset_type, seq, String(serial_number).trim(), targetLocationId, workstation_id || null, status || 'Up Running']
  );
  await logEvent(c, rows[0].id, userId, 'CREATED', `Registered as ${code} (status: ${status || 'Up Running'})`);
  return rows[0];
}

router.post(
  '/assets',
  admin,
  wrap(async (req, res) => {
    try {
      const created = await db.tx((c) => createAsset(c, req.user.id, req.body || {}));
      res.status(201).json(created);
    } catch (err) {
      throw pgToHttp(err);
    }
  })
);

// Bulk import: rows are { asset_type, serial_number, location_code, workstation_code, asset_code? }
router.post(
  '/assets/import',
  admin,
  wrap(async (req, res) => {
    const rows = Array.isArray(req.body && req.body.rows) ? req.body.rows : null;
    if (!rows || !rows.length) throw badRequest('No rows to import');
    if (rows.length > 5000) throw badRequest('Too many rows (max 5000)');
    let created = 0;
    const errors = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      try {
        await db.tx(async (c) => {
          const ws = await c.query(
            `SELECT w.id FROM workstations w JOIN locations l ON l.id=w.location_id
             WHERE w.is_active AND l.is_active AND l.code=$1 AND w.code=$2`,
            [String(r.location_code || '').trim(), String(r.workstation_code || '').trim()]
          );
          if (!ws.rows[0]) throw badRequest('Workstation not found');
          await createAsset(c, req.user.id, {
            asset_type: String(r.asset_type || '').trim().toUpperCase(),
            serial_number: r.serial_number,
            asset_code: r.asset_code,
            workstation_id: ws.rows[0].id,
          });
        });
        created++;
      } catch (err) {
        const e = pgToHttp(err);
        errors.push({ row: i + 1, error: e.status ? e.message : 'Unexpected error' });
      }
    }
    res.json({ created, errors });
  })
);

router.put(
  '/assets/:id',
  admin,
  wrap(async (req, res) => {
    const { serial_number, location_id, workstation_id, status } = req.body || {};
    try {
      await db.tx(async (c) => {
        const cur = await c.query(
          `${BASE_SELECT} WHERE a.id=$1 AND a.is_active FOR UPDATE OF a`,
          [req.params.id]
        );
        if (!cur.rows[0]) throw notFound('Asset not found');
        const old = cur.rows[0];

        let targetLocationId = location_id || old.location_id;
        let targetWsId = workstation_id !== undefined ? (workstation_id ? Number(workstation_id) : null) : old.workstation_id;

        if (targetWsId) {
          const dest = await c.query(
            `SELECT w.id, w.code, w.location_id, l.code AS location_code FROM workstations w JOIN locations l ON l.id=w.location_id
             WHERE w.id=$1 AND w.is_active`,
            [targetWsId]
          );
          if (!dest.rows[0]) throw badRequest('Workstation not found');
          targetLocationId = dest.rows[0].location_id;
          if (targetWsId !== old.workstation_id) {
            await logEvent(
              c,
              old.id,
              req.user.id,
              'MOVED',
              `${old.location_code}/${old.workstation_code || 'storage'} -> ${dest.rows[0].location_code}/${dest.rows[0].code}`
            );
          }
        } else if (targetWsId === null && old.workstation_id !== null) {
          const destLoc = await c.query('SELECT code FROM locations WHERE id=$1', [targetLocationId]);
          await logEvent(
            c,
            old.id,
            req.user.id,
            'MOVED',
            `${old.location_code}/${old.workstation_code} -> ${destLoc.rows[0]?.code || 'STORAGE'}`
          );
        }

        if (status && status !== old.status) {
          if (!STATUSES.includes(status)) throw badRequest(`Status must be one of: ${STATUSES.join(', ')}`);
          await logEvent(c, old.id, req.user.id, 'STATUS_CHANGED', `${old.status} -> ${status}`);
        }

        if (serial_number && String(serial_number).trim() !== old.serial_number) {
          await logEvent(c, old.id, req.user.id, 'SERIAL_CHANGED', `${old.serial_number} -> ${serial_number}`);
        }

        await c.query(
          `UPDATE assets SET serial_number=$1, location_id=$2, workstation_id=$3, status=$4 WHERE id=$5`,
          [
            serial_number ? String(serial_number).trim() : old.serial_number,
            targetLocationId,
            targetWsId,
            status || old.status,
            old.id,
          ]
        );
      });
      res.json({ ok: true });
    } catch (err) {
      throw pgToHttp(err);
    }
  })
);

// Change device status. "Replaced" requires a replacement asset of the same type.
router.patch(
  '/assets/:id/status',
  staff,
  wrap(async (req, res) => {
    const { status, replaced_by_id } = req.body || {};
    if (!STATUSES.includes(status)) throw badRequest(`Status must be one of: ${STATUSES.join(', ')}`);
    await db.tx(async (c) => {
      const cur = await c.query(`${BASE_SELECT} WHERE a.id=$1 AND a.is_active FOR UPDATE OF a`, [
        req.params.id,
      ]);
      const asset = cur.rows[0];
      if (!asset) throw notFound('Asset not found');
      let replacement = null;
      if (status === 'Replaced') {
        if (!replaced_by_id) throw badRequest('A replacement asset is required for status Replaced');
        if (Number(replaced_by_id) === asset.id) throw badRequest('An asset cannot replace itself');
        const r = await c.query(`${BASE_SELECT} WHERE a.id=$1 AND a.is_active FOR UPDATE OF a`, [replaced_by_id]);
        replacement = r.rows[0];
        if (!replacement) throw badRequest('Replacement asset not found');
        if (replacement.asset_type !== asset.asset_type) {
          throw badRequest('Replacement asset must be of the same type');
        }
        if (replacement.status === 'Replaced') throw badRequest('Replacement asset is itself replaced');

        // Automatic Swap Workflow:
        // 1. Find STORAGE location id
        const storageRes = await c.query("SELECT id FROM locations WHERE code='STORAGE'");
        const storageId = storageRes.rows[0]?.id || asset.location_id;

        // 2. Put old asset to STORAGE with status 'Replaced' and NULL workstation
        await c.query(
          `UPDATE assets SET status='Replaced', replaced_by_id=$1, workstation_id=NULL, location_id=$2 WHERE id=$3`,
          [replacement.id, storageId, asset.id]
        );
        await logEvent(
          c,
          asset.id,
          req.user.id,
          'STATUS_CHANGED',
          `${asset.status} -> Replaced (replaced by ${replacement.asset_code})`
        );
        await logEvent(c, asset.id, req.user.id, 'MOVED', `Moved to In Storage`);

        // 3. Move replacement asset to the workstation and set status to 'Up Running'
        if (asset.workstation_id) {
          await c.query(
            `UPDATE assets SET workstation_id=$1, location_id=$2, status='Up Running' WHERE id=$3`,
            [asset.workstation_id, asset.location_id, replacement.id]
          );
          await logEvent(
            c,
            replacement.id,
            req.user.id,
            'STATUS_CHANGED',
            `${replacement.status} -> Up Running (replaces ${asset.asset_code})`
          );
          await logEvent(
            c,
            replacement.id,
            req.user.id,
            'MOVED',
            `Assigned to ${asset.location_code}/${asset.workstation_code} (replaces ${asset.asset_code})`
          );
        }
      } else {
        await c.query('UPDATE assets SET status=$1 WHERE id=$2', [status, asset.id]);
        await logEvent(
          c,
          asset.id,
          req.user.id,
          'STATUS_CHANGED',
          `${asset.status} -> ${status}`
        );
      }
    });
    res.json({ ok: true });
  })
);

// Soft delete: keep the record, flag inactive and suffix unique codes.
router.delete(
  '/assets/:id',
  admin,
  wrap(async (req, res) => {
    const { rowCount } = await db.query(
      `UPDATE assets SET is_active=FALSE, asset_code=asset_code||$1, serial_number=serial_number||$1
       WHERE id=$2 AND is_active`,
      [softDeleteSuffix(), req.params.id]
    );
    if (!rowCount) throw notFound('Asset not found');
    res.status(204).end();
  })
);

module.exports = router;
