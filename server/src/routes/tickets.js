const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const db = require('../db');
const config = require('../config');
const { authenticate, requireRole } = require('../auth');
const { wrap, badRequest, notFound, logEvent } = require('../http');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };

// Whitelist PNG/JPG/JPEG only, max 10 MB per file.
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) =>
      cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: config.maxUploadBytes, files: 5 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED[ext] && ALLOWED[ext] === file.mimetype) return cb(null, true);
    cb(badRequest('Only PNG, JPG and JPEG images are allowed'));
  },
});

const router = express.Router();
router.use(authenticate);
const staff = requireRole('ADMIN', 'TECHNICIAN');

const TICKET_SELECT = `
  SELECT t.id, t.asset_id, a.asset_code, a.asset_type, a.status AS asset_status,
         t.issue_notes, t.resolution, t.status, t.created_at, t.resolved_at, u.full_name AS created_by_name,
         COALESCE((SELECT json_agg(json_build_object('id', x.id, 'original_name', x.original_name,
           'mime_type', x.mime_type, 'size_bytes', x.size_bytes) ORDER BY x.id)
           FROM ticket_attachments x WHERE x.ticket_id=t.id), '[]') AS attachments
  FROM tickets t JOIN assets a ON a.id=t.asset_id LEFT JOIN users u ON u.id=t.created_by`;

async function saveAttachments(c, ticketId, files) {
  for (const f of files || []) {
    await c.query(
      `INSERT INTO ticket_attachments (ticket_id, original_name, stored_name, mime_type, size_bytes)
       VALUES ($1,$2,$3,$4,$5)`,
      [ticketId, f.originalname, f.filename, f.mimetype, f.size]
    );
  }
}

const cleanup = (files) => (files || []).forEach((f) => fs.unlink(f.path, () => {}));

router.get(
  '/tickets',
  wrap(async (req, res) => {
    const params = [];
    let where = '';
    if (req.query.status) {
      params.push(req.query.status);
      where = 'WHERE t.status=$1';
    }
    const { rows } = await db.query(`${TICKET_SELECT} ${where} ORDER BY t.created_at DESC`, params);
    res.json(rows);
  })
);

// Open a repair ticket; the asset automatically changes to Broken.
router.post(
  '/assets/:id/tickets',
  staff,
  upload.array('files', 5),
  wrap(async (req, res) => {
    try {
      const notes = String((req.body && req.body.issue_notes) || '').trim();
      if (!notes) throw badRequest('Issue notes are required');
      const ticket = await db.tx(async (c) => {
        const a = await c.query('SELECT id, status FROM assets WHERE id=$1 AND is_active FOR UPDATE', [
          req.params.id,
        ]);
        if (!a.rows[0]) throw notFound('Asset not found');
        const t = await c.query(
          'INSERT INTO tickets (asset_id, issue_notes, created_by) VALUES ($1,$2,$3) RETURNING id',
          [a.rows[0].id, notes, req.user.id]
        );
        await saveAttachments(c, t.rows[0].id, req.files);
        if (a.rows[0].status === 'Up Running') {
          await c.query("UPDATE assets SET status='Broken' WHERE id=$1", [a.rows[0].id]);
          await logEvent(c, a.rows[0].id, req.user.id, 'STATUS_CHANGED', 'Up Running -> Broken (repair ticket)');
        }
        await logEvent(c, a.rows[0].id, req.user.id, 'TICKET_OPENED', notes);
        return t.rows[0];
      });
      res.status(201).json(ticket);
    } catch (err) {
      cleanup(req.files);
      throw err;
    }
  })
);

// Add resolution notes / resolve ticket / upload more documents.
router.patch(
  '/tickets/:id',
  staff,
  upload.array('files', 5),
  wrap(async (req, res) => {
    try {
      const { resolution, status, restore } = req.body || {};
      if (status && !['Open', 'Resolved'].includes(status)) throw badRequest('Invalid status');
      await db.tx(async (c) => {
        const cur = await c.query('SELECT * FROM tickets WHERE id=$1 FOR UPDATE', [req.params.id]);
        const t = cur.rows[0];
        if (!t) throw notFound('Ticket not found');
        const newStatus = status || t.status;
        await c.query(
          `UPDATE tickets SET resolution=COALESCE($1,resolution), status=$2,
             resolved_at = CASE WHEN $2='Resolved' THEN COALESCE(resolved_at, now()) ELSE NULL END
           WHERE id=$3`,
          [resolution != null ? String(resolution) : null, newStatus, t.id]
        );
        await saveAttachments(c, t.id, req.files);
        if (newStatus === 'Resolved' && t.status !== 'Resolved') {
          await logEvent(c, t.asset_id, req.user.id, 'TICKET_RESOLVED', resolution || null);
          if (restore === 'true' || restore === true) {
            const r = await c.query(
              "UPDATE assets SET status='Up Running' WHERE id=$1 AND status='Broken' RETURNING id",
              [t.asset_id]
            );
            if (r.rowCount) {
              await logEvent(c, t.asset_id, req.user.id, 'STATUS_CHANGED', 'Broken -> Up Running (ticket resolved)');
            }
          }
        }
      });
      const { rows } = await db.query(`${TICKET_SELECT} WHERE t.id=$1`, [req.params.id]);
      res.json(rows[0]);
    } catch (err) {
      cleanup(req.files);
      throw err;
    }
  })
);

// Authenticated download of an attachment (fetched as blob by the client).
router.get(
  '/attachments/:id',
  wrap(async (req, res) => {
    const { rows } = await db.query('SELECT * FROM ticket_attachments WHERE id=$1', [req.params.id]);
    if (!rows[0]) throw notFound('Attachment not found');
    res.type(rows[0].mime_type).sendFile(path.join(UPLOAD_DIR, rows[0].stored_name));
  })
);

module.exports = router;
