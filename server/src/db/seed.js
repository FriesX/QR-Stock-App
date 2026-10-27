const bcrypt = require('bcryptjs');
const db = require('../db');
const { initSchema } = require('./init');
const { TYPE_KEYS, formatAssetCode } = require('../assetTypes');

// Demo layout: 3 floors x 3 workstations, some workstations deliberately incomplete.
const FLOORS = [
  { code: 'LT2', name: 'Floor 2', no: 2, missing: { N003: ['MOUSE', 'HEADSET'] } },
  { code: 'LT3', name: 'Floor 3', no: 3, missing: { N003: ['MONITOR'] } },
  { code: 'LT4', name: 'Floor 4', no: 4, missing: { N002: ['HEADSET'], N003: ['KEYBOARD', 'MOUSE'] } },
];
const SERIAL_PREFIX = { CPU: 'DLCPU', MONITOR: 'MDMON', KEYBOARD: 'KBKEY', MOUSE: 'MSMOU', HEADSET: 'HDHDS' };

async function seed({ force = false } = {}) {
  await initSchema();
  const existing = await db.query('SELECT COUNT(*)::int AS n FROM users');
  if (existing.rows[0].n > 0) {
    if (!force) {
      throw new Error('Database already contains data. Re-run with --force to wipe and re-seed.');
    }
    await db.query(
      `TRUNCATE audit_scans, audit_sessions, ticket_attachments, tickets, asset_history, assets,
       workstations, locations, users RESTART IDENTITY CASCADE`
    );
  }

  const users = [
    ['admin', 'admin123', 'Administrator', 'ADMIN'],
    ['technician', 'tech123', 'IT Support Technician', 'TECHNICIAN'],
    ['user', 'user123', 'Inventory Staff', 'USER'],
  ];
  const ids = {};
  for (const [username, pw, full, role] of users) {
    const r = await db.query(
      'INSERT INTO users (username, password_hash, full_name, role) VALUES ($1,$2,$3,$4) RETURNING id',
      [username, await bcrypt.hash(pw, 10), full, role]
    );
    ids[username] = r.rows[0].id;
  }

  const storageLoc = await db.query(
    "INSERT INTO locations (code, name) VALUES ('STORAGE', 'In Storage') RETURNING id"
  );
  const storageId = storageLoc.rows[0].id;

  const seqs = Object.fromEntries(TYPE_KEYS.map((t) => [t, 0]));
  let brokenAssetId = null;
  for (const floor of FLOORS) {
    const loc = await db.query('INSERT INTO locations (code, name) VALUES ($1,$2) RETURNING id', [
      floor.code,
      floor.name,
    ]);
    for (let n = 1; n <= 3; n++) {
      const wsCode = `N00${n}`;
      const ws = await db.query(
        'INSERT INTO workstations (location_id, code) VALUES ($1,$2) RETURNING id',
        [loc.rows[0].id, `${floor.code}-${wsCode}`]
      );
      for (const type of TYPE_KEYS) {
        if ((floor.missing[wsCode] || []).includes(type)) continue;
        const seq = ++seqs[type];
        const a = await db.query(
          `INSERT INTO assets (asset_code, asset_type, seq, serial_number, location_id, workstation_id, status)
           VALUES ($1,$2,$3,$4,$5,$6,'Up Running') RETURNING id`,
          [formatAssetCode(type, seq), type, seq, `${SERIAL_PREFIX[type]}${floor.no}${n}${String(seq).padStart(4, '0')}`, loc.rows[0].id, ws.rows[0].id]
        );
        await db.query(
          "INSERT INTO asset_history (asset_id, event, detail, user_id) VALUES ($1,'CREATED',$2,$3)",
          [a.rows[0].id, `Registered as ${formatAssetCode(type, seq)}`, ids.admin]
        );
        if (floor.no === 3 && n === 2 && type === 'MONITOR') brokenAssetId = a.rows[0].id;
      }
    }
  }

  // Seed spare assets in Storage (unassigned to workstations)
  const spares = [
    { type: 'MONITOR', status: 'New', serial: 'SPARE-MD-0001' },
    { type: 'KEYBOARD', status: 'Repaired', serial: 'SPARE-KB-0001' },
    { type: 'MOUSE', status: 'Broken', serial: 'SPARE-MO-0001' },
  ];
  for (const sp of spares) {
    const seq = ++seqs[sp.type];
    const a = await db.query(
      `INSERT INTO assets (asset_code, asset_type, seq, serial_number, location_id, workstation_id, status)
       VALUES ($1,$2,$3,$4,$5,NULL,$6) RETURNING id`,
      [formatAssetCode(sp.type, seq), sp.type, seq, sp.serial, storageId, sp.status]
    );
    await db.query(
      "INSERT INTO asset_history (asset_id, event, detail, user_id) VALUES ($1,'CREATED',$2,$3)",
      [a.rows[0].id, `Registered in storage as ${sp.status}`, ids.admin]
    );
  }

  // One broken monitor with an open repair ticket
  await db.query("UPDATE assets SET status='Broken' WHERE id=$1", [brokenAssetId]);
  await db.query(
    "INSERT INTO tickets (asset_id, issue_notes, created_by) VALUES ($1,'Screen flickers and goes black after 10 minutes',$2)",
    [brokenAssetId, ids.technician]
  );
  await db.query(
    "INSERT INTO asset_history (asset_id, event, detail, user_id) VALUES ($1,'STATUS_CHANGED','Up Running -> Broken (repair ticket)',$2)",
    [brokenAssetId, ids.technician]
  );
}

module.exports = { seed };

if (require.main === module) {
  seed({ force: process.argv.includes('--force') })
    .then(() => {
      console.log('Seeded. Demo logins: admin/admin123, technician/tech123, user/user123');
      return db.close();
    })
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
