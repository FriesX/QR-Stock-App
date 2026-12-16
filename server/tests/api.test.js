/**
 * API integration tests. They need a real PostgreSQL database and are skipped
 * unless TEST_DATABASE_URL is set (the schema is created and data is WIPED in that database).
 */
require('dotenv').config();
const request = require('supertest');

const TEST_URL = process.env.TEST_DATABASE_URL;
const d = TEST_URL ? describe : describe.skip;

d('API', () => {
  let app;
  let db;
  const tokens = {};
  const auth = (role) => ({ Authorization: `Bearer ${tokens[role]}` });

  beforeAll(async () => {
    db = require('../src/db');
    db.setPool(TEST_URL);
    const { seed } = require('../src/db/seed');
    await seed({ force: true });
    app = require('../src/app').createApp();
    for (const [role, username, password] of [
      ['admin', 'admin', 'admin123'],
      ['tech', 'technician', 'tech123'],
      ['user', 'user', 'user123'],
    ]) {
      const res = await request(app).post('/api/auth/login').send({ username, password });
      tokens[role] = res.body.token;
    }
  }, 15000);
  afterAll(async () => {
    if (db) await db.close();
  });

  it('rejects bad credentials and unauthenticated calls', async () => {
    await request(app).post('/api/auth/login').send({ username: 'admin', password: 'x' }).expect(401);
    await request(app).get('/api/assets').expect(401);
  });

  it('enforces RBAC on write and audit endpoints', async () => {
    await request(app).post('/api/locations').set(auth('user')).send({ code: 'X', name: 'X' }).expect(403);
    await request(app).delete('/api/assets/1').set(auth('tech')).expect(403);
    await request(app).get('/api/audits').set(auth('user')).expect(403);
    await request(app).get('/api/assets').set(auth('user')).expect(200);
  });

  it('soft-deletes assets with a suffix and frees the code', async () => {
    const created = await request(app)
      .post('/api/assets')
      .set(auth('admin'))
      .send({ asset_type: 'MOUSE', serial_number: 'SOFT-1', workstation_id: 1 })
      .expect(201);
    await request(app).delete(`/api/assets/${created.body.id}`).set(auth('admin')).expect(204);
    const row = (await db.query('SELECT * FROM assets WHERE id=$1', [created.body.id])).rows[0];
    expect(row.is_active).toBe(false);
    expect(row.asset_code).toMatch(/_DEL_\d+$/);
    await request(app).get(`/api/assets/${created.body.id}`).set(auth('admin')).expect(404);
  });

  it('requires a same-type replacement for status Replaced and swaps workstation with storage', async () => {
    const list = await request(app).get('/api/assets?type=MONITOR').set(auth('admin'));
    const [a, b] = list.body;
    await request(app).patch(`/api/assets/${a.id}/status`).set(auth('tech')).send({ status: 'Replaced' }).expect(400);
    await request(app).patch(`/api/assets/${a.id}/status`).set(auth('tech')).send({ status: 'Replaced', replaced_by_id: b.id }).expect(200);

    // Old asset moved to storage, new asset moved to workstation
    const oldRow = (await db.query('SELECT * FROM assets WHERE id=$1', [a.id])).rows[0];
    const newRow = (await db.query('SELECT * FROM assets WHERE id=$1', [b.id])).rows[0];
    expect(oldRow.status).toBe('Replaced');
    expect(oldRow.workstation_id).toBeNull();
    expect(newRow.status).toBe('Up Running');
    expect(newRow.workstation_id).toBe(a.workstation_id);
  });

  it('returns bundled workstation peripherals on asset detail', async () => {
    const cpu = (await request(app).get('/api/assets?type=CPU').set(auth('admin'))).body[0];
    const res = await request(app).get(`/api/assets/${cpu.id}`).set(auth('admin')).expect(200);
    expect(Array.isArray(res.body.peripherals)).toBe(true);
    expect(res.body.peripherals.length).toBeGreaterThan(0);
    expect(res.body.peripherals.every((p) => p.id !== cpu.id)).toBe(true);
  });

  it('allows creating assets in storage with status New or Repaired without a workstation', async () => {
    const storageLoc = (await db.query("SELECT id FROM locations WHERE code='STORAGE'")).rows[0];
    const created = await request(app)
      .post('/api/assets')
      .set(auth('admin'))
      .send({ asset_type: 'HEADSET', serial_number: 'NEW-HD-99', location_id: storageLoc.id, status: 'New' })
      .expect(201);
    const row = (await db.query('SELECT * FROM assets WHERE id=$1', [created.body.id])).rows[0];
    expect(row.status).toBe('New');
    expect(row.workstation_id).toBeNull();
  });

  it('classifies scans and computes MISSING on close', async () => {
    const loc = (await request(app).get('/api/locations').set(auth('admin'))).body[0];
    const session = (await request(app).post('/api/audits').set(auth('admin')).send({ location_id: loc.id }).expect(201)).body;
    const assets = (await request(app).get(`/api/assets?location_id=${loc.id}`).set(auth('admin'))).body;
    const other = (await request(app).get('/api/assets').set(auth('admin'))).body.find((x) => x.location_id !== loc.id);

    const scan = (code) => request(app).post(`/api/audits/${session.id}/scan`).set(auth('tech')).send({ code }).expect(200);
    expect((await scan(assets[0].asset_code)).body.result).toBe('MATCHED');
    expect((await scan(assets[0].asset_code)).body.result).toBe('DUPLICATE');
    expect((await scan('COM-DL-9999')).body.result).toBe('UNKNOWN');
    expect((await scan(other.asset_code)).body.result).toBe('MISMATCH_LOC');

    await request(app).get(`/api/audits/${session.id}/export`).set(auth('admin')).expect(409);
    const closed = await request(app).post(`/api/audits/${session.id}/close`).set(auth('admin')).expect(200);
    expect(closed.body.missing).toBe(assets.length - 1);
    const xlsx = await request(app).get(`/api/audits/${session.id}/export`).set(auth('admin')).expect(200);
    expect(xlsx.headers['content-type']).toMatch(/spreadsheetml/);
  });

  it('allows only admins to delete audit sessions and cascades scan logs', async () => {
    const loc = (await request(app).get('/api/locations').set(auth('admin'))).body[0];
    const session = (await request(app).post('/api/audits').set(auth('admin')).send({ location_id: loc.id }).expect(201)).body;
    await request(app).post(`/api/audits/${session.id}/scan`).set(auth('tech')).send({ code: 'UNKNOWN-DEL-1' }).expect(200);

    await request(app).delete(`/api/audits/${session.id}`).set(auth('user')).expect(403);
    await request(app).delete(`/api/audits/${session.id}`).set(auth('tech')).expect(403);
    await request(app).delete(`/api/audits/${session.id}`).set(auth('admin')).expect(204);
    await request(app).get(`/api/audits/${session.id}`).set(auth('admin')).expect(404);
    await request(app).delete(`/api/audits/${session.id}`).set(auth('admin')).expect(404);

    const remainingScans = (await db.query('SELECT COUNT(*)::int AS n FROM audit_scans WHERE session_id=$1', [session.id])).rows[0].n;
    expect(remainingScans).toBe(0);
  });
});
