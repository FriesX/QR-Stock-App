import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';

export default function PrintLabel() {
    const [assets, setAssets] = useState([]);
    const [locations, setLocations] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    
    // Filter & Search
    const [searchQuery, setSearchQuery] = useState('');
    const [locFilter, setLocFilter] = useState('Semua');
    const [typeFilter, setTypeFilter] = useState('Semua');
    
    // Selection
    const [selectedIds, setSelectedIds] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [resAssets, resLocs] = await Promise.all([
                    axios.get('http://10.1.10.2:3001/api/all-assets'),
                    axios.get('http://10.1.10.2:3001/api/locations')
                ]);
                setAssets(resAssets.data);
                setLocations(resLocs.data);
            } catch (err) {
                console.error("Gagal mengambil data:", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, []);

    const filteredAssets = assets.filter(a => {
        const matchLoc = locFilter === 'Semua' || a.location_name === locFilter;
        const matchType = typeFilter === 'Semua' || a.asset_type === typeFilter;
        const q = searchQuery.toLowerCase();
        const matchSearch = a.workstation_code.toLowerCase().includes(q) || 
                            a.unique_asset_id.toLowerCase().includes(q) || 
                            (a.serial_number && a.serial_number.toLowerCase().includes(q));
        
        // Keamanan ganda: buang data yang mengandung _DELETED_ jika bocor
        const notDeleted = !a.workstation_code.includes('_DELETED_') && !a.unique_asset_id.includes('_DELETED_');
        
        return matchLoc && matchType && matchSearch && notDeleted;
    });

    const handleSelectAll = (e) => {
        if (e.target.checked) setSelectedIds(filteredAssets.map(a => a.unique_asset_id));
        else setSelectedIds([]);
    };

    const handleSelectOne = (id) => {
        if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter(i => i !== id));
        else setSelectedIds([...selectedIds, id]);
    };

    const handlePrint = () => {
        if (selectedIds.length === 0) return alert("Pilih minimal 1 aset untuk dicetak.");
        window.print();
    };

    const selectedAssetsData = filteredAssets.filter(a => selectedIds.includes(a.unique_asset_id));

    return (
        <div>
            {/* INJECTION CSS KHUSUS PRINT */}
            <style>{`
                @media screen {
                    .print-area { display: none; }
                }
                @media print {
                    body * { visibility: hidden; }
                    .print-area, .print-area * { visibility: visible; }
                    .print-area { 
                        position: absolute; left: 0; top: 0; width: 100%; 
                        display: flex; flex-wrap: wrap; gap: 15px; justify-content: flex-start;
                    }
                    .no-print { display: none !important; }
                    
                    /* STYLING LABEL SESUAI GAMBAR PRD */
                    .label-box {
                        width: 320px;
                        height: 140px;
                        border: 4px solid black;
                        padding: 15px;
                        display: flex;
                        align-items: center;
                        gap: 20px;
                        box-sizing: border-box;
                        page-break-inside: avoid;
                        background: white;
                        margin-bottom: 5px;
                    }
                    .label-text {
                        text-align: left; /* PERBAIKAN: Memaksa area teks menjadi rata kiri */
                        width: 100%;
                    }
                    .label-text p {
                        margin: 4px 0;
                        font-size: 14px;
                        font-family: Arial, Helvetica, sans-serif;
                        color: black;
                        line-height: 1.2;
                        font-weight: 500;
                        text-align: left; /* PERBAIKAN: Memastikan setiap baris paragraf rata kiri */
                    }
                }
            `}</style>

            {/* --- UI DASHBOARD (Sembunyi saat diprint) --- */}
            <div className="no-print" style={{ paddingBottom: '50px' }}>
                <h1 style={{ color: '#2c3e50', borderBottom: '3px solid #3498db', paddingBottom: '10px', marginBottom: '25px', textAlign: 'center' }}>
                    Cetak Label Aset
                </h1>

                <div style={{ background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
                    <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', marginBottom: '15px' }}>
                        <input 
                            type="text" placeholder="Cari Workstation, Asset ID, atau SN..." 
                            value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                            style={{ flex: 2, padding: '10px', borderRadius: '4px', border: '1px solid #ccc', backgroundColor: 'white', color: '#2c3e50' }}
                        />
                        <select value={locFilter} onChange={e => setLocFilter(e.target.value)} style={{ flex: 1, padding: '10px', borderRadius: '4px', border: '1px solid #ccc', backgroundColor: 'white', color: '#2c3e50' }}>
                            <option value="Semua">Semua Lantai</option>
                            {locations.map(loc => <option key={loc.id} value={loc.name}>{loc.name}</option>)}
                        </select>
                        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ flex: 1, padding: '10px', borderRadius: '4px', border: '1px solid #ccc', backgroundColor: 'white', color: '#2c3e50' }}>
                            <option value="Semua">Semua Device</option>
                            <option value="CPU">CPU</option>
                            <option value="Monitor">Monitor</option>
                            <option value="Keyboard">Keyboard</option>
                            <option value="Mouse">Mouse</option>
                            <option value="Headset">Headset</option>
                        </select>
                        <button onClick={handlePrint} style={{ padding: '10px 20px', background: '#2ecc71', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                            Print ({selectedIds.length}) Label Terpilih
                        </button>
                    </div>
                </div>

                <div style={{ background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead style={{ background: '#ecf0f1' }}>
                            <tr>
                                <th style={{ padding: '12px', borderBottom: '2px solid #bdc3c7', width: '50px', textAlign: 'center' }}>
                                    <input 
                                        type="checkbox" 
                                        onChange={handleSelectAll} 
                                        checked={selectedIds.length === filteredAssets.length && filteredAssets.length > 0} 
                                    />
                                </th>
                                <th style={{ padding: '12px', borderBottom: '2px solid #bdc3c7' }}>Lokasi</th>
                                <th style={{ padding: '12px', borderBottom: '2px solid #bdc3c7' }}>Workstation</th>
                                <th style={{ padding: '12px', borderBottom: '2px solid #bdc3c7' }}>Jenis</th>
                                <th style={{ padding: '12px', borderBottom: '2px solid #bdc3c7' }}>Asset ID</th>
                                <th style={{ padding: '12px', borderBottom: '2px solid #bdc3c7' }}>Serial Number</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr><td colSpan="6" style={{ padding: '15px', textAlign: 'center' }}>Memuat data...</td></tr>
                            ) : filteredAssets.length === 0 ? (
                                <tr><td colSpan="6" style={{ padding: '15px', textAlign: 'center', color: '#7f8c8d' }}>Tidak ada aset ditemukan.</td></tr>
                            ) : (
                                filteredAssets.map(asset => (
                                    <tr key={asset.unique_asset_id} style={{ borderBottom: '1px solid #eee', background: selectedIds.includes(asset.unique_asset_id) ? '#d4efdf' : 'white' }}>
                                        <td style={{ padding: '12px', textAlign: 'center' }}>
                                            <input 
                                                type="checkbox" 
                                                checked={selectedIds.includes(asset.unique_asset_id)}
                                                onChange={() => handleSelectOne(asset.unique_asset_id)}
                                            />
                                        </td>
                                        <td style={{ padding: '12px' }}>{asset.location_name}</td>
                                        <td style={{ padding: '12px', fontWeight: 'bold' }}>{asset.workstation_code}</td>
                                        <td style={{ padding: '12px' }}>{asset.asset_type}</td>
                                        <td style={{ padding: '12px', fontWeight: 'bold', color: '#2980b9' }}>{asset.unique_asset_id}</td>
                                        <td style={{ padding: '12px' }}>{asset.serial_number || '-'}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* --- AREA PRINT (Sembunyi di layar, muncul di kertas / PDF) --- */}
            <div className="print-area">
                {selectedAssetsData.map(asset => (
                    <div key={asset.unique_asset_id} className="label-box">
                        <div>
                            <QRCodeSVG value={asset.unique_asset_id} size={90} />
                        </div>
                        <div className="label-text">
                            <p>Asset ID: {asset.unique_asset_id}</p>
                            <p>Tipe: {asset.asset_type}</p>
                            <p>WS: {asset.workstation_code}</p>
                            <p>SN: {asset.serial_number || '-'}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}