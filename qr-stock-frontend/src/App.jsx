import React, { useState, useEffect, createContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import Dashboard from './Dashboard';
import MasterData from './MasterData';
import WorkstationDetail from './WorkstationDetail';
import AssetDetail from './AssetDetail';
import ScanAsset from './ScanAsset';
import PrintLabel from './PrintLabel';
import Login from './Login';

// 🌟 1. BUAT CONTEXT GLOBAL: Ini agar file lain tahu siapa yang sedang login
export const AuthContext = createContext();

export default function App() {
    const [user, setUser] = useState(null);

    // 🌟 2. CEK SESSION: Saat web dibuka, cek apakah sebelumnya sudah login
    useEffect(() => {
        const loggedInUser = localStorage.getItem('qr_app_user');
        if (loggedInUser) {
            setUser(JSON.parse(loggedInUser));
        }
    }, []);

    const handleLoginSuccess = (userData) => {
        localStorage.setItem('qr_app_user', JSON.stringify(userData));
        setUser(userData);
    };

    const handleLogout = () => {
        localStorage.removeItem('qr_app_user');
        setUser(null);
    };

    // 🌟 3. PELINDUNG UTAMA: Jika belum login, HANYA tampilkan halaman Login
    if (!user) {
        return <Login onLogin={handleLoginSuccess} />;
    }

    // 🌟 4. RENDER APLIKASI JIKA SUDAH LOGIN
    return (
        <AuthContext.Provider value={user}>
            <Router>
                <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#ecf0f1', fontFamily: 'Arial, sans-serif' }}>
                    
                    <nav className="no-print" style={{ width: '250px', backgroundColor: '#2c3e50', padding: '20px', color: 'white', display: 'flex', flexDirection: 'column' }}>
                        <div>
                            <h2 style={{ color: 'white', borderBottom: '2px solid #34495e', paddingBottom: '10px' }}>QR Stock App</h2>
                            
                            <div style={{ marginBottom: '30px', fontSize: '14px', color: '#bdc3c7', background: '#34495e', padding: '10px', borderRadius: '4px' }}>
                                Login sebagai:<br/>
                                <strong style={{ color: '#2ecc71', fontSize: '16px' }}>{user.username}</strong> ({user.role})
                            </div>

                            <ul style={{ listStyle: 'none', padding: 0 }}>
                                <li style={{ marginBottom: '20px' }}>
                                    <Link to="/" style={{ color: '#ecf0f1', textDecoration: 'none', fontSize: '16px' }}>Dashboard</Link>
                                </li>
                                <li style={{ marginBottom: '20px' }}>
                                    <Link to="/master" style={{ color: '#ecf0f1', textDecoration: 'none', fontSize: '16px' }}>Master Data</Link>
                                </li>
                                
                                {/* 🌟 PROTEKSI MENU: Scan Aset HANYA MUNCUL jika Administrator */}
                                {user.role === 'Administrator' && (
                                    <li style={{ marginBottom: '20px' }}>
                                        <Link to="/scan" style={{ color: '#ecf0f1', textDecoration: 'none', fontSize: '16px' }}>Scan Aset (Audit)</Link>
                                    </li>
                                )}

                                <li style={{ marginBottom: '20px' }}>
                                    <Link to="/print" style={{ color: '#ecf0f1', textDecoration: 'none', fontSize: '16px' }}>Cetak Label</Link>
                                </li>
                            </ul>
                        </div>
                        
                        <button onClick={handleLogout} style={{ marginTop: 'auto', padding: '10px', background: '#e74c3c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                            Keluar (Logout)
                        </button>
                    </nav>

                    <main style={{ flex: 1, padding: '30px', overflowY: 'auto' }}>
                        <Routes>
                            <Route path="/" element={<Dashboard />} />
                            <Route path="/master" element={<MasterData />} />
                            <Route path="/workstation/:id" element={<WorkstationDetail />} />
                            <Route path="/asset/:id" element={<AssetDetail />} />
                            <Route path="/print" element={<PrintLabel />} />
                            
                            {/* 🌟 PROTEKSI URL: Jika User biasa mencoba akses URL /scan secara manual, tendang ke Dashboard */}
                            <Route path="/scan" element={user.role === 'Administrator' ? <ScanAsset /> : <Navigate to="/" />} />
                        </Routes>
                    </main>
                </div>
            </Router>
        </AuthContext.Provider>
    );
}