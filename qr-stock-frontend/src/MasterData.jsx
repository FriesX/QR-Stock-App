import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function MasterData() {
    const [locations, setLocations] = useState([]);
    const [workstations, setWorkstations] = useState([]);
    const [message, setMessage] = useState({ text: '', type: '' });

    // State Form Lokasi
    const [locCode, setLocCode] = useState('');
    const [locName, setLocName] = useState('');

    // State Form Workstation
    const [wsSelectedLocId, setWsSelectedLocId] = useState('');
    const [wsCode, setWsCode] = useState('');

    // State Form Asset & Filter
    const [assetFilterLocId, setAssetFilterLocId] = useState('');
    const [assetWsSearch, setAssetWsSearch] = useState('');
    const [assetWsId, setAssetWsId] = useState('');
    const [assetType, setAssetType] = useState('CPU');
    const [assetUniqueId, setAssetUniqueId] = useState('');
    const [assetSerialNumber, setAssetSerialNumber] = useState(''); // State Baru SN

    const showMessage = (text, type = 'success') => {
        setMessage({ text, type });
        setTimeout(() => setMessage({ text: '', type: '' }), 5000);
    };

    const loadData = async () => {
        try {
            const resLoc = await axios.get('http://10.1.10.2:3001/api/locations');
            setLocations(resLoc.data);
            
            const resWs = await axios.get('http://10.1.10.2:3001/api/workstations-raw');
            setWorkstations(resWs.data);
        } catch (err) {
            console.error("Gagal memuat dropdown:", err);
        }
    };

    useEffect(() => { loadData(); }, []);

    const filteredAssetWorkstations = workstations.filter(ws => {
        const matchLoc = assetFilterLocId === '' || ws.location_id === assetFilterLocId;
        const matchSearch = ws.code.toLowerCase().includes(assetWsSearch.toLowerCase());
        return matchLoc && matchSearch;
    });

    const handleAddLocation = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://10.1.10.2:3001/api/locations', { code: locCode, name: locName });
            showMessage(`Lokasi ${locName} berhasil ditambahkan!`);
            setLocCode(''); setLocName(''); loadData();
        } catch (err) { showMessage(err.response?.data?.error || 'Gagal menambah lokasi.', 'error'); }
    };

    const handleAddWorkstation = async (e) => {
        e.preventDefault();
        if (!wsSelectedLocId) return showMessage('Pilih lokasi lantai terlebih dahulu!', 'error');
        try {
            await axios.post('http://10.1.10.2:3001/api/workstations', { location_id: wsSelectedLocId, code: wsCode });
            showMessage(`Workstation ${wsCode} berhasil ditambahkan!`);
            setWsCode(''); loadData();
        } catch (err) { showMessage(err.response?.data?.error || 'Gagal menambah WS.', 'error'); }
    };

    const handleAddAsset = async (e) => {
        e.preventDefault();
        if (!assetWsId) return showMessage('Pilih Workstation terlebih dahulu!', 'error');
        try {
            await axios.post('http://10.1.10.2:3001/api/assets', { 
                workstation_id: assetWsId, 
                unique_asset_id: assetUniqueId, 
                asset_type: assetType,
                serial_number: assetSerialNumber // Penambahan SN
            });
            showMessage(`Aset ${assetUniqueId} berhasil ditambahkan!`);
            setAssetUniqueId('');
            setAssetSerialNumber(''); // Bersihkan form
        } catch (err) { showMessage(err.response?.data?.error || 'Gagal menambah Aset.', 'error'); }
    };

    const inputStyle = { padding: '8px', border: '1px solid #ccc', borderRadius: '4px', width: '200px' };
    const btnStyle = { padding: '8px 15px', background: '#3498db', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' };

    return (
        <div style={{ paddingBottom: '50px' }}>
            <h1 style={{ color: '#2c3e50', borderBottom: '3px solid #3498db', paddingBottom: '10px', marginBottom: '25px' }}>
    Manajemen Master Data
</h1>
            
            {message.text && (
                <div style={{ padding: '15px', background: message.type === 'error' ? '#f8d7da' : '#d4edda', color: message.type === 'error' ? '#721c24' : '#155724', borderRadius: '4px', marginBottom: '20px' }}>
                    {message.text}
                </div>
            )}

            {/* 1. Form Tambah Lokasi */}
            <div style={{ background: 'white', padding: '20px', marginBottom: '20px', borderRadius: '8px', borderLeft: '5px solid #2ecc71' }}>
                <h3>1. Tambah Lokasi (Lantai)</h3>
                <form onSubmit={handleAddLocation} style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <input type="text" placeholder="Kode (ex: LT-04)" value={locCode} onChange={e => setLocCode(e.target.value)} required style={inputStyle} />
                    <input type="text" placeholder="Nama (ex: Lantai 4)" value={locName} onChange={e => setLocName(e.target.value)} required style={inputStyle} />
                    <button type="submit" style={btnStyle}>Simpan Lokasi</button>
                </form>
            </div>

            {/* 2. Form Tambah Workstation */}
            <div style={{ background: 'white', padding: '20px', marginBottom: '20px', borderRadius: '8px', borderLeft: '5px solid #f1c40f' }}>
                <h3>2. Tambah Workstation</h3>
                <form onSubmit={handleAddWorkstation} style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <select value={wsSelectedLocId} onChange={e => setWsSelectedLocId(e.target.value)} required style={inputStyle}>
                        <option value="">-- Pilih Lantai --</option>
                        {locations.map(loc => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
                    </select>
                    <input type="text" placeholder="Workstation ID (ex: N005)" value={wsCode} onChange={e => setWsCode(e.target.value)} required style={inputStyle} />
                    <button type="submit" style={btnStyle}>Simpan Workstation</button>
                </form>
            </div>

            {/* 3. Form Tambah Aset */}
            <div style={{ background: 'white', padding: '20px', marginBottom: '20px', borderRadius: '8px', borderLeft: '5px solid #e74c3c' }}>
                <h3>3. Tambah Aset Perangkat</h3>
                
                <div style={{ display: 'flex', gap: '15px', marginBottom: '15px', paddingBottom: '15px', borderBottom: '1px dashed #ccc' }}>
                    <select value={assetFilterLocId} onChange={e => { setAssetFilterLocId(e.target.value); setAssetWsId(''); }} style={{...inputStyle, background: '#f9f9f9'}}>
                        <option value="">-- Filter Berdasarkan Lantai --</option>
                        {locations.map(loc => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
                    </select>
                    <input type="text" placeholder="Cari Workstation ID..." value={assetWsSearch} onChange={e => { setAssetWsSearch(e.target.value); setAssetWsId(''); }} style={{...inputStyle, background: '#f9f9f9'}} />
                    <span style={{ alignSelf: 'center', fontSize: '14px', color: '#666' }}>
                        Ditemukan: {filteredAssetWorkstations.length} WS
                    </span>
                </div>

                <form onSubmit={handleAddAsset} style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <select value={assetWsId} onChange={e => setAssetWsId(e.target.value)} required style={inputStyle}>
                        <option value="">-- Pilih Workstation Hasil Filter --</option>
                        {filteredAssetWorkstations.map(ws => (
                            <option key={ws.id} value={ws.id}>{ws.code} ({ws.location_name})</option>
                        ))}
                    </select>
                    <select value={assetType} onChange={e => setAssetType(e.target.value)} style={inputStyle}>
                        <option value="CPU">CPU</option>
                        <option value="Monitor">Monitor</option>
                        <option value="Keyboard">Keyboard</option>
                        <option value="Mouse">Mouse</option>
                        <option value="Headset">Headset</option>
                    </select>
                    
                    {/* Kolom Serial Number yang hanya muncul untuk CPU & Monitor */}
                    {(assetType === 'CPU' || assetType === 'Monitor') && (
                        <input 
                            type="text" 
                            placeholder="Serial Number (Opsional)" 
                            value={assetSerialNumber} 
                            onChange={e => setAssetSerialNumber(e.target.value)} 
                            style={inputStyle} 
                        />
                    )}

                    <input type="text" placeholder="Unique ID (ex: AST-MON-001)" value={assetUniqueId} onChange={e => setAssetUniqueId(e.target.value)} required style={{...inputStyle, width: '250px'}} />
                    <button type="submit" style={btnStyle}>Simpan Aset</button>
                </form>
            </div>
        </div>
    );
}