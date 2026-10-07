import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from './App'; // 🌟 1. IMPORT CONTEXT DARI APP.JSX

export default function Dashboard() {
    const [workstations, setWorkstations] = useState([]);
    
    // 🌟 2. AMBIL DATA USER YANG SEDANG LOGIN
    const user = useContext(AuthContext); 

    useEffect(() => {
        fetchWorkstations();
    }, []);

    const fetchWorkstations = async () => {
        try {
            const res = await axios.get('http://10.1.10.2:3001/api/workstations');
            setWorkstations(res.data);
        } catch (err) {
            console.error("Gagal mengambil data dashboard", err);
        }
    };

    const handleDeleteWorkstation = async (id, code) => {
        const confirm = window.confirm(`Yakin ingin menghapus workstation ${code} beserta semua aset di dalamnya?`);
        if (!confirm) return;

        try {
            await axios.patch(`http://10.1.10.2:3001/api/workstations/${id}/soft-delete`);
            alert('Workstation berhasil dihapus.');
            fetchWorkstations(); 
        } catch (err) {
            alert('Gagal menghapus workstation.');
        }
    };

    return (
        <div>
            <h1 style={{ color: '#2c3e50', borderBottom: '3px solid #3498db', paddingBottom: '10px', marginBottom: '25px' }}>
                Dashboard Utama
            </h1>

            <div style={{ background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead style={{ background: '#ecf0f1' }}>
                        <tr>
                            <th style={{ padding: '12px', borderBottom: '2px solid #bdc3c7' }}>Lokasi</th>
                            <th style={{ padding: '12px', borderBottom: '2px solid #bdc3c7' }}>Workstation</th>
                            <th style={{ padding: '12px', borderBottom: '2px solid #bdc3c7' }}>Status CPU</th>
                            <th style={{ padding: '12px', borderBottom: '2px solid #bdc3c7' }}>Status Monitor</th>
                            <th style={{ padding: '12px', borderBottom: '2px solid #bdc3c7', textAlign: 'center' }}>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {workstations.length === 0 ? (
                            <tr>
                                <td colSpan="5" style={{ padding: '15px', textAlign: 'center', color: '#7f8c8d' }}>
                                    Belum ada data workstation.
                                </td>
                            </tr>
                        ) : (
                            workstations.map(ws => (
                                <tr key={ws.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '12px' }}>{ws.location_name}</td>
                                    <td style={{ padding: '12px', fontWeight: 'bold' }}>{ws.workstation_code}</td>
                                    <td style={{ padding: '12px' }}>
                                        <span style={{ 
                                            padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold',
                                            background: ws.status_cpu === 'Up Running' ? '#2ecc71' : ws.status_cpu === 'Broken' ? '#e74c3c' : '#95a5a6',
                                            color: 'white'
                                        }}>{ws.status_cpu}</span>
                                    </td>
                                    <td style={{ padding: '12px' }}>
                                        <span style={{ 
                                            padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold',
                                            background: ws.status_monitor === 'Up Running' ? '#2ecc71' : ws.status_monitor === 'Broken' ? '#e74c3c' : '#95a5a6',
                                            color: 'white'
                                        }}>{ws.status_monitor}</span>
                                    </td>
                                    <td style={{ padding: '12px', textAlign: 'center' }}>
                                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                                            <Link to={`/workstation/${ws.id}`} style={{ padding: '6px 12px', background: '#3498db', color: 'white', textDecoration: 'none', borderRadius: '4px', fontSize: '13px', fontWeight: 'bold' }}>
                                                Detail
                                            </Link>

                                            {/* 🌟 3. RESTRICTION LOGIC: Tombol Hapus HANYA muncul jika role adalah Administrator */}
                                            {user?.role === 'Administrator' && (
                                                <button 
                                                    onClick={() => handleDeleteWorkstation(ws.id, ws.workstation_code)}
                                                    style={{ padding: '6px 12px', background: '#e74c3c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}
                                                >
                                                    Hapus
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}