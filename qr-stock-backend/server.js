require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const ExcelJS = require('exceljs');

const app = express();
app.use(express.json());
app.use(cors());

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

pool.connect().then(() => console.log('✅ Terhubung ke database PostgreSQL')).catch(err => console.error('❌ Error database:', err));

// --- 1. ENDPOINT: MASTER DATA ---
app.get('/api/locations', async (req, res) => {
    try { res.json((await pool.query('SELECT id, code, name FROM locations WHERE is_active = TRUE ORDER BY name')).rows); } 
    catch (err) { res.status(500).json({ error: 'Gagal memuat' }); }
});
app.get('/api/workstations-raw', async (req, res) => {
    try { res.json((await pool.query('SELECT w.id, w.code, w.location_id, l.name as location_name FROM workstations w JOIN locations l ON w.location_id = l.id WHERE w.is_active = TRUE')).rows); } 
    catch (err) { res.status(500).json({ error: 'Gagal memuat' }); }
});
app.post('/api/locations', async (req, res) => {
    try {
        const result = await pool.query('INSERT INTO locations (code, name) VALUES ($1, $2) RETURNING *', [req.body.code, req.body.name]);
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: 'Gagal menambah' }); }
});
app.post('/api/workstations', async (req, res) => {
    try {
        const result = await pool.query('INSERT INTO workstations (location_id, code) VALUES ($1, $2) RETURNING *', [req.body.location_id, req.body.code]);
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: 'Gagal menambah' }); }
});
app.post('/api/assets', async (req, res) => {
    try {
        const sn = req.body.serial_number && req.body.serial_number.trim() !== '' ? req.body.serial_number.trim() : null;
        const result = await pool.query(
            `INSERT INTO assets (workstation_id, unique_asset_id, asset_type, serial_number, device_status) VALUES ($1, $2, $3, $4, 'Up Running') RETURNING *`, 
            [req.body.workstation_id, req.body.unique_asset_id, req.body.asset_type, sn]
        );
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: 'Gagal menambah aset' }); }
});

// --- 2. ENDPOINT: DASHBOARD & DETAIL ---
app.get('/api/workstations', async (req, res) => {
    try {
        const query = `
            SELECT w.id, w.code AS workstation_code, l.name AS location_name,
            COALESCE(MAX(CASE WHEN a.asset_type = 'CPU' THEN a.device_status END), 'Belum Ada') AS status_cpu,
            COALESCE(MAX(CASE WHEN a.asset_type = 'Monitor' THEN a.device_status END), 'Belum Ada') AS status_monitor,
            STRING_AGG(a.unique_asset_id, ' ') AS asset_ids, STRING_AGG(a.serial_number, ' ') AS serial_numbers
            FROM workstations w JOIN locations l ON w.location_id = l.id
            LEFT JOIN assets a ON a.workstation_id = w.id AND a.is_active = TRUE
            WHERE w.is_active = TRUE GROUP BY w.id, w.code, l.name ORDER BY l.name, w.code;`;
        res.json((await pool.query(query)).rows);
    } catch (err) { res.status(500).json({ error: 'Gagal memuat' }); }
});
app.get('/api/workstations/:id', async (req, res) => {
    try {
        const wsQuery = await pool.query('SELECT w.id, w.code, l.name as location_name FROM workstations w JOIN locations l ON w.location_id = l.id WHERE w.id = $1 AND w.is_active = TRUE', [req.params.id]);
        if (wsQuery.rows.length === 0) return res.status(404).json({ error: 'Not found' });
        const assetQuery = await pool.query('SELECT id, unique_asset_id, asset_type, device_status FROM assets WHERE workstation_id = $1 AND is_active = TRUE', [wsQuery.rows[0].id]);
        res.json({ ...wsQuery.rows[0], assets: assetQuery.rows });
    } catch (err) { res.status(500).json({ error: 'Gagal memuat' }); }
});
app.get('/api/assets/:uniqueAssetId', async (req, res) => {
    try {
        const query = `SELECT a.id, a.workstation_id, a.unique_asset_id, a.asset_type, a.serial_number, a.device_status, w.code as workstation_code, l.name as location_name FROM assets a LEFT JOIN workstations w ON a.workstation_id = w.id LEFT JOIN locations l ON w.location_id = l.id WHERE a.unique_asset_id = $1 AND a.is_active = TRUE`;
        res.json((await pool.query(query, [req.params.uniqueAssetId])).rows[0] || {});
    } catch (err) { res.status(500).json({ error: 'Gagal memuat' }); }
});

// --- 3. ENDPOINT: SOFT DELETE ---
app.patch('/api/assets/:uniqueAssetId/soft-delete', async (req, res) => {
    try {
        const { uniqueAssetId } = req.params; const ts = Date.now();
        const check = await pool.query('SELECT serial_number FROM assets WHERE unique_asset_id = $1 AND is_active = TRUE', [uniqueAssetId]);
        if(check.rows.length === 0) return res.status(404).send();
        const newSn = check.rows[0].serial_number ? `${check.rows[0].serial_number}_DEL_${ts}` : null;
        await pool.query(`UPDATE assets SET is_active = FALSE, unique_asset_id = $1, serial_number = $2 WHERE unique_asset_id = $3 AND is_active = TRUE`, [`${uniqueAssetId}_DEL_${ts}`, newSn, uniqueAssetId]);
        res.json({ message: 'Deleted' });
    } catch (err) { res.status(500).send(); }
});
app.patch('/api/workstations/:id/soft-delete', async (req, res) => {
    try {
        const ts = Date.now();
        await pool.query(`UPDATE workstations SET is_active = FALSE, code = code || '_DEL_' || $1 WHERE id = $2`, [ts, req.params.id]);
        await pool.query(`UPDATE assets SET is_active = FALSE, unique_asset_id = unique_asset_id || '_DEL_' || $1 WHERE workstation_id = $2`, [ts, req.params.id]);
        res.json({ message: 'Deleted' });
    } catch (err) { res.status(500).send(); }
});

// --- 4. ENDPOINT: TIKET REPARASI ---
app.get('/api/assets/:uniqueAssetId/tickets', async (req, res) => {
    try {
        res.json((await pool.query(`SELECT rt.* FROM repair_tickets rt JOIN assets a ON rt.asset_id = a.id WHERE a.unique_asset_id = $1 ORDER BY rt.opened_at DESC`, [req.params.uniqueAssetId])).rows);
    } catch (err) { res.status(500).send(); }
});
app.post('/api/repair-tickets', async (req, res) => {
    const { asset_id, issue_notes, change_to_broken } = req.body;
    if (!issue_notes || issue_notes.length < 10) return res.status(400).send();
    try {
        await pool.query('BEGIN');
        const ticketNumber = `TKT-${Math.floor(10000 + Math.random() * 90000)}`;
        
        // PERBAIKAN: Ambil ID Admin asli pertama dari database daripada pakai UUID dummy
        const adminQuery = await pool.query("SELECT id FROM users WHERE role = 'Administrator' LIMIT 1");
        const reportedBy = adminQuery.rows[0].id;

        await pool.query(`INSERT INTO repair_tickets (ticket_number, asset_id, reported_by, issue_notes, status) VALUES ($1, $2, $3, $4, 'Open')`, [ticketNumber, asset_id, reportedBy, issue_notes]);
        if (change_to_broken) await pool.query(`UPDATE assets SET device_status = 'Broken', updated_at = NOW() WHERE id = $1`, [asset_id]);
        await pool.query('COMMIT');
        res.json({ message: 'Created', ticketNumber });
    } catch (err) { await pool.query('ROLLBACK'); res.status(500).send(); }
});
app.patch('/api/repair-tickets/:ticketId', async (req, res) => {
    try {
        const { diagnosis_notes, resolution_notes, status } = req.body;
        let query = `UPDATE repair_tickets SET diagnosis_notes = $1, resolution_notes = $2, status = $3, updated_at = NOW()`;
        if (status === 'Closed') query += `, closed_at = NOW() `;
        res.json((await pool.query(query + ` WHERE id = $4 RETURNING *`, [diagnosis_notes, resolution_notes, status, req.params.ticketId])).rows[0]);
    } catch (err) { res.status(500).send(); }
});

// --- 5. ENDPOINT: AUDIT SESSION ---
app.get('/api/audits', async (req, res) => {
    try {
        res.json((await pool.query(`SELECT a.id, a.session_name, a.status, a.started_at, a.completed_at, l.name as location_name FROM audit_sessions a JOIN locations l ON a.location_id = l.id WHERE a.is_active = TRUE ORDER BY a.started_at DESC`)).rows);
    } catch (err) { res.status(500).send(); }
});
app.post('/api/audits', async (req, res) => {
    try {
        // PERBAIKAN: Sama dengan repair tickets, gunakan ID Admin asli
        const adminQuery = await pool.query("SELECT id FROM users WHERE role = 'Administrator' LIMIT 1");
        const startedBy = adminQuery.rows[0].id;

        const result = await pool.query(`INSERT INTO audit_sessions (session_name, location_id, started_by) VALUES ($1, $2, $3) RETURNING *`, [req.body.session_name, req.body.location_id, startedBy]);
        res.json(result.rows[0]);
    } catch (err) { res.status(500).send(); }
});
app.get('/api/audits/:id/progress', async (req, res) => {
    try {
        const { id } = req.params;
        const query = `
            SELECT a.unique_asset_id, a.asset_type, w.code AS workstation_code, CASE WHEN sc.scan_result IS NOT NULL THEN sc.scan_result ELSE 'PENDING' END as scan_status
            FROM assets a JOIN workstations w ON a.workstation_id = w.id JOIN audit_sessions ses ON w.location_id = ses.location_id
            LEFT JOIN audit_scans sc ON sc.scanned_asset_id = a.unique_asset_id AND sc.audit_session_id = ses.id
            WHERE ses.id = $1 AND a.is_active = TRUE AND w.is_active = TRUE ORDER BY w.code, a.asset_type;
        `;
        res.json((await pool.query(query, [id])).rows);
    } catch (err) { res.status(500).json({ error: 'Gagal memuat progress audit' }); }
});
app.post('/api/audits/:id/scan', async (req, res) => {
    try {
        const { id } = req.params; const cleanScanId = req.body.scanned_value.trim();
        const session = await pool.query('SELECT location_id, status FROM audit_sessions WHERE id = $1 AND is_active = TRUE', [id]);
        if (session.rows.length === 0) return res.status(404).json({ error: 'Sesi tidak ditemukan' });
        if (session.rows[0].status === 'Completed') return res.status(400).json({ error: 'Sesi sudah ditutup' });
        
        const auditLocId = session.rows[0].location_id;
        const asset = await pool.query(`SELECT a.id, w.location_id FROM assets a JOIN workstations w ON a.workstation_id = w.id WHERE a.unique_asset_id = $1 AND a.is_active = TRUE`, [cleanScanId]);

        let scanResult = 'UNKNOWN'; let message = `Aset ${cleanScanId} TIDAK TERDAFTAR!`;
        if (asset.rows.length > 0) {
            if (asset.rows[0].location_id === auditLocId) { scanResult = 'MATCHED'; message = `OK! Cocok dengan lokasi ini.`; } 
            else { scanResult = 'MISMATCH_LOC'; message = `PERINGATAN! Aset ini harusnya di lantai lain.`; }
        }
        
        const checkDuplicate = await pool.query('SELECT id FROM audit_scans WHERE audit_session_id = $1 AND scanned_asset_id = $2', [id, cleanScanId]);
        if(checkDuplicate.rows.length === 0) {
            await pool.query(`INSERT INTO audit_scans (audit_session_id, scanned_asset_id, scan_result) VALUES ($1, $2, $3)`, [id, cleanScanId, scanResult]);
        }
        res.json({ result: scanResult, message: message });
    } catch (err) { res.status(500).send(); }
});
app.patch('/api/audits/:id/close', async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { id } = req.params;
        const session = await client.query('SELECT location_id FROM audit_sessions WHERE id = $1 AND is_active = TRUE', [id]);
        if (session.rows.length === 0) throw new Error('Not found');
        const locationId = session.rows[0].location_id;

        const missingQuery = `SELECT a.unique_asset_id FROM assets a JOIN workstations w ON a.workstation_id = w.id WHERE w.location_id = $1 AND a.is_active = TRUE AND w.is_active = TRUE AND a.unique_asset_id NOT IN (SELECT scanned_asset_id FROM audit_scans WHERE audit_session_id = $2 AND scan_result = 'MATCHED')`;
        const missingAssets = await client.query(missingQuery, [locationId, id]);

        for (let row of missingAssets.rows) {
            await client.query(`INSERT INTO audit_scans (audit_session_id, scanned_asset_id, scan_result) VALUES ($1, $2, 'MISSING')`, [id, row.unique_asset_id]);
        }
        await client.query(`UPDATE audit_sessions SET status = 'Completed', completed_at = NOW() WHERE id = $1`, [id]);
        await client.query('COMMIT');
        res.json({ message: 'Sesi ditutup' });
    } catch (err) { await client.query('ROLLBACK'); res.status(500).send(); } 
    finally { client.release(); }
});
app.patch('/api/audits/:id/soft-delete', async (req, res) => {
    try {
        const { id } = req.params; const ts = Date.now();
        const session = await pool.query('SELECT session_name FROM audit_sessions WHERE id = $1 AND is_active = TRUE', [id]);
        if (session.rows.length === 0) return res.status(404).json({ error: 'Sesi tidak ditemukan' });
        
        const newName = `${session.rows[0].session_name}_DELETED_${ts}`;
        await pool.query(`UPDATE audit_sessions SET is_active = FALSE, session_name = $1 WHERE id = $2`, [newName, id]);
        res.json({ message: 'Sesi audit berhasil dihapus.' });
    } catch (err) { res.status(500).json({ error: 'Gagal menghapus sesi.' }); }
});
app.get('/api/audits/:id/export', async (req, res) => {
    try {
        const { id } = req.params;
        const sessionData = await pool.query(`SELECT a.session_name, l.name as loc_name FROM audit_sessions a JOIN locations l ON a.location_id = l.id WHERE a.id = $1 AND a.is_active = TRUE`, [id]);
        if (sessionData.rows.length === 0) return res.status(404).send();
        
        const scanData = await pool.query(`SELECT scanned_asset_id, scan_result, scanned_at FROM audit_scans WHERE audit_session_id = $1 ORDER BY scan_result, scanned_at DESC`, [id]);
        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet('Hasil Audit');
        
        sheet.columns = [
            { header: 'Unique Asset ID', key: 'id', width: 25 },
            { header: 'Status Scan', key: 'status', width: 20 },
            { header: 'Waktu Scan / Deteksi', key: 'time', width: 30 }
        ];
        sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2C3E50' } };

        scanData.rows.forEach(row => {
            sheet.addRow({ id: row.scanned_asset_id, status: row.scan_result, time: row.scanned_at ? new Date(row.scanned_at).toLocaleString('id-ID') : 'Otomatis Sistem' });
        });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="Audit_${sessionData.rows[0].session_name}.xlsx"`);
        await workbook.xlsx.write(res);
        res.end();
    } catch (err) { res.status(500).send(); }
});

// --- 6. ENDPOINT: CETAK LABEL ---
app.get('/api/all-assets', async (req, res) => {
    try {
        const query = `
            SELECT a.id, a.unique_asset_id, a.asset_type, a.serial_number, w.code AS workstation_code, l.name AS location_name
            FROM assets a JOIN workstations w ON a.workstation_id = w.id JOIN locations l ON w.location_id = l.id
            WHERE a.is_active = TRUE AND w.is_active = TRUE ORDER BY l.name, w.code, a.asset_type;
        `;
        res.json((await pool.query(query)).rows);
    } catch (err) { res.status(500).json({ error: 'Gagal memuat semua aset' }); }
});

// --- 7. ENDPOINT: AUTHENTICATION (LOGIN) ---
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await pool.query('SELECT id, username, role FROM users WHERE username = $1 AND password = $2 AND is_active = TRUE', [username, password]);
        
        if (user.rows.length === 0) return res.status(401).json({ error: 'Username atau password salah!' });
        res.json(user.rows[0]);
    } catch (err) { res.status(500).json({ error: 'Terjadi kesalahan server.' }); }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => { console.log(`🚀 Server berjalan di port ${PORT}`); });