import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

export default function ScanAsset() {
    const [locations, setLocations] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [newSessionName, setNewSessionName] = useState('');
    const [selectedLocId, setSelectedLocId] = useState('');
    
    const [activeSession, setActiveSession] = useState(null);
    const [scanInput, setScanInput] = useState('');
    const [scanResults, setScanResults] = useState([]);
    
    const [expectedAssets, setExpectedAssets] = useState([]);
    const [typeFilter, setTypeFilter] = useState('Semua');
    
    const scanInputRef = useRef(null);

    useEffect(() => { fetchLocations(); fetchSessions(); }, []);
    useEffect(() => { if (activeSession && scanInputRef.current) scanInputRef.current.focus(); }, [activeSession, scanResults, expectedAssets, typeFilter]);

    const fetchLocations = async () => { try { setLocations((await axios.get('http://10.1.10.2:3001/api/locations')).data); } catch (err) {} };
    const fetchSessions = async () => { try { setSessions((await axios.get('http://10.1.10.2:3001/api/audits')).data); } catch (err) {} };

    const fetchExpectedAssets = async (sessionId) => {
        try {
            const res = await axios.get(`http://10.1.10.2:3001/api/audits/${sessionId}/progress`);
            setExpectedAssets(res.data);
        } catch (err) { console.error('Gagal memuat senarai aset jangkaan'); }
    };

    const handleCreateSession = async (e) => {
        e.preventDefault();
        if (!selectedLocId || !newSessionName) return alert('Isi Nama Sesi dan Pilih Lokasi!');
        try {
            const res = await axios.post('http://10.1.10.2:3001/api/audits', { session_name: newSessionName, location_id: selectedLocId });
            setNewSessionName(''); fetchSessions();
            const newSession = { ...res.data, location_name: locations.find(l => l.id === selectedLocId)?.name };
            setActiveSession(newSession);
            fetchExpectedAssets(newSession.id);
        } catch (err) { alert('Gagal membuat sesi audit.'); }
    };

    const handleActivateSession = (session) => {
        setActiveSession(session);
        setScanResults([]);
        setTypeFilter('Semua');
        fetchExpectedAssets(session.id);
    };

    const handleBackToMenu = () => {
        setActiveSession(null);
        setExpectedAssets([]);
        setScanResults([]);
        fetchSessions();
    };

    const handleScanSubmit = async (e) => {
        e.preventDefault();
        if (!scanInput.trim()) return;
        const currentScanValue = scanInput.trim();
        setScanInput('');
        
        try {
            const res = await axios.post(`http://10.1.10.2:3001/api/audits/${activeSession.id}/scan`, { scanned_value: currentScanValue });
            setScanResults(prev => [{ id: Date.now(), value: currentScanValue, status: res.data.result, message: res.data.message }, ...prev]);
            
            if (res.data.result === 'MATCHED') {
                setExpectedAssets(prev => prev.map(a => 
                    a.unique_asset_id === currentScanValue ? { ...a, scan_status: 'MATCHED' } : a
                ));
            }
        } catch (err) {
            setScanResults(prev => [{ id: Date.now(), value: currentScanValue, status: 'ERROR', message: 'Gagal menghubungi server.' }, ...prev]);
        }
    };

    const handleCloseSession = async () => {
        const confirm = window.confirm("Yakin ingin menutup sesi ini?\n\nSemua aset di lantai ini yang BELUM di-scan akan dicatat sebagai MISSING.");
        if (!confirm) return;
        try {
            await axios.patch(`http://10.1.10.2:3001/api/audits/${activeSession.id}/close`);
            alert("Sesi ditutup! Data MISSING telah direkap.");
            setActiveSession(null); setExpectedAssets([]); setScanResults([]); fetchSessions();
        } catch (err) { alert("Gagal menutup sesi audit."); }
    };

    const handleDeleteSession = async (sessionId, sessionName) => {
        const confirm = window.confirm(`YAKIN INGIN MENGHAPUS SESI "${sessionName}"?`);
        if (!confirm) return;
        try { await axios.patch(`http://10.1.10.2:3001/api/audits/${sessionId}/soft-delete`); alert("Sesi dihapus."); fetchSessions(); } 
        catch (err) { alert("Ralat semasa menghapus sesi."); }
    };

    const getStatusColor = (status) => {
        if (status === 'MATCHED') return '#2ecc71';
        if (status === 'MISMATCH_LOC') return '#f39c12';
        if (status === 'UNKNOWN') return '#e74c3c';
        if (status === 'MISSING') return '#8e44ad';
        return '#95a5a6';
    };

    const filteredExpectedAssets = expectedAssets.filter(a => {
        const matchType = typeFilter === 'Semua' || a.asset_type === typeFilter;
        const notDeleted = !a.workstation_code.includes('_DELETED_') && !a.unique_asset_id.includes('_DELETED_');
        return matchType && notDeleted;
    });

    return (
        <div style={{ paddingBottom: '50px' }}>
            <h1 style={{ color: '#2c3e50', borderBottom: '3px solid #3498db', paddingBottom: '10px', marginBottom: '25px', textAlign: 'center' }}>
                Modul Audit Session
            </h1>

            {!activeSession ? (
                <div style={{ display: 'flex', gap: '20px' }}>
                    <div style={{ flex: 1, background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ marginTop: 0 }}>Mulai Sesi Audit Baru</h3>
                        <form onSubmit={handleCreateSession} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            {/* PERBAIKAN: Tambah backgroundColor putih */}
                            <input type="text" placeholder="Nama Sesi (Cth: Audit Q3 - LT2)" value={newSessionName} onChange={e => setNewSessionName(e.target.value)} style={{ padding: '10px', borderRadius: '4px', border: '1px solid #ccc', color: '#2c3e50', backgroundColor: 'white' }} />
                            {/* PERBAIKAN: Tambah backgroundColor putih */}
                            <select value={selectedLocId} onChange={e => setSelectedLocId(e.target.value)} style={{ padding: '10px', borderRadius: '4px', border: '1px solid #ccc', color: '#2c3e50', backgroundColor: 'white' }}>
                                <option value="">-- Pilih Lantai Target --</option>
                                {locations.map(loc => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
                            </select>
                            <button type="submit" style={{ padding: '10px', background: '#3498db', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Buat & Mulai Scan</button>
                        </form>
                    </div>
                    <div style={{ flex: 1, background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ marginTop: 0 }}>Riwayat Sesi Audit</h3>
                        {sessions.length === 0 ? <p>Belum ada sesi audit.</p> : (
                            <ul style={{ paddingLeft: '20px', listStyle: 'none', padding: 0 }}>
                                {sessions.map(s => (
                                    <li key={s.id} style={{ marginBottom: '15px', paddingBottom: '10px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <strong>{s.session_name}</strong> <br/>
                                            <small style={{ color: '#7f8c8d' }}>Lokasi: {s.location_name} | Status: <b style={{ color: s.status === 'Completed' ? 'green' : 'orange' }}>{s.status}</b></small>
                                        </div>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            {s.status === 'Completed' ? (
                                                <button onClick={() => window.open(`http://10.1.10.2:3001/api/audits/${s.id}/export`, '_blank')} style={{ padding: '6px 12px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>📥 Export Excel</button>
                                            ) : (
                                                <button onClick={() => handleActivateSession(s)} style={{ padding: '6px 12px', background: '#f39c12', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>▶️ Lanjutkan</button>
                                            )}
                                            <button onClick={() => handleDeleteSession(s.id, s.session_name)} style={{ padding: '6px 12px', background: '#e74c3c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }} title="Hapus Sesi">Hapus</button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            ) : (
                <div style={{ background: 'white', padding: '30px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <h2 style={{ margin: 0, color: '#2c3e50' }}>{activeSession.session_name}</h2>
                        
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button onClick={handleBackToMenu} style={{ padding: '8px 15px', background: '#7f8c8d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                                ⬅️ Kembali (Simpan Progress)
                            </button>
                            <button onClick={handleCloseSession} style={{ padding: '8px 15px', background: '#e74c3c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                                Tutup Sesi & Hitung MISSING
                            </button>
                        </div>
                    </div>
                    <p style={{ fontSize: '16px', color: '#7f8c8d', marginBottom: '20px' }}>Target Lokasi: <strong>{activeSession.location_name}</strong></p>

                    <form onSubmit={handleScanSubmit} style={{ marginBottom: '30px', textAlign: 'center' }}>
                        <input 
                            ref={scanInputRef} type="text" placeholder="Arahkan kursor ke sini, lalu imbas label QR..." 
                            value={scanInput} onChange={e => setScanInput(e.target.value)}
                            style={{ 
                                width: '80%', 
                                padding: '15px', 
                                fontSize: '20px', 
                                border: '2px solid #3498db', 
                                borderRadius: '8px', 
                                textAlign: 'center', 
                                backgroundColor: 'white', // PERBAIKAN: Dipaksa menjadi putih
                                color: '#2c3e50',
                                fontWeight: 'bold'
                            }} autoFocus
                        />
                    </form>

                    <div style={{ marginBottom: '30px', border: '1px solid #bdc3c7', borderRadius: '8px', padding: '15px', background: '#fdfefe' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                            <h3 style={{ margin: 0, color: '#34495e' }}>Tabel Asset</h3>
                            <div>
                                <label style={{ marginRight: '10px', fontWeight: 'bold', color: '#555' }}>Filter By:</label>
                                {/* PERBAIKAN: Tambah backgroundColor putih di dropdown filter ini */}
                                <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ padding: '6px', borderRadius: '4px', border: '1px solid #ccc', color: '#2c3e50', backgroundColor: 'white' }}>
                                    <option value="Semua">Semua Aset</option>
                                    <option value="CPU">CPU</option>
                                    <option value="Monitor">Monitor</option>
                                    <option value="Keyboard">Keyboard</option>
                                    <option value="Mouse">Mouse</option>
                                    <option value="Headset">Headset</option>
                                </select>
                            </div>
                        </div>

                        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead style={{ position: 'sticky', top: 0, background: '#ecf0f1' }}>
                                    <tr>
                                        <th style={{ padding: '10px', borderBottom: '2px solid #bdc3c7' }}>Workstation</th>
                                        <th style={{ padding: '10px', borderBottom: '2px solid #bdc3c7' }}>Jenis Aset</th>
                                        <th style={{ padding: '10px', borderBottom: '2px solid #bdc3c7' }}>Unique Asset ID</th>
                                        <th style={{ padding: '10px', borderBottom: '2px solid #bdc3c7' }}>Status Imbasan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredExpectedAssets.length === 0 ? (
                                        <tr><td colSpan="4" style={{ padding: '15px', textAlign: 'center', color: '#999' }}>Tiada aset direkodkan untuk lokasi ini.</td></tr>
                                    ) : (
                                        filteredExpectedAssets.map(asset => (
                                            <tr key={asset.unique_asset_id} style={{ 
                                                background: asset.scan_status === 'MATCHED' ? '#d4efdf' : 'white',
                                                transition: 'background-color 0.3s ease'
                                            }}>
                                                <td style={{ padding: '10px', borderBottom: '1px solid #eee' }}>{asset.workstation_code}</td>
                                                <td style={{ padding: '10px', borderBottom: '1px solid #eee' }}>{asset.asset_type}</td>
                                                <td style={{ padding: '10px', borderBottom: '1px solid #eee', fontWeight: 'bold' }}>{asset.unique_asset_id}</td>
                                                <td style={{ padding: '10px', borderBottom: '1px solid #eee', fontWeight: 'bold', color: asset.scan_status === 'MATCHED' ? '#27ae60' : '#95a5a6' }}>
                                                    {asset.scan_status === 'MATCHED' ? '✓ SELESAI' : 'MENUNGGU'}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div style={{ textAlign: 'left', background: '#f4f6f7', padding: '20px', borderRadius: '8px', maxHeight: '250px', overflowY: 'auto' }}>
                        <h4 style={{ marginTop: 0, borderBottom: '1px solid #ccc', paddingBottom: '10px', color: '#7f8c8d' }}>Riwayat Log Pemindaian Terkini</h4>
                        {scanResults.length === 0 ? <p style={{ color: '#999', fontStyle: 'italic', fontSize: '14px' }}>Belum ada rekod log semasa.</p> : (
                            scanResults.map(res => (
                                <div key={res.id} style={{ padding: '10px', marginBottom: '8px', borderRadius: '4px', borderLeft: `5px solid ${getStatusColor(res.status)}`, background: 'white', fontSize: '14px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <strong style={{ color: '#2c3e50' }}>{res.value}</strong>
                                        <span style={{ fontWeight: 'bold', color: getStatusColor(res.status) }}>{res.status}</span>
                                    </div>
                                    <div style={{ color: '#555', marginTop: '3px' }}>{res.message}</div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}