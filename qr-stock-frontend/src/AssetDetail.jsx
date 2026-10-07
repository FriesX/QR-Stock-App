import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { QRCodeCanvas } from 'qrcode.react';

export default function AssetDetail() {
    const { id } = useParams(); 
    const [asset, setAsset] = useState(null);
    const [tickets, setTickets] = useState([]);
    
    // State untuk form Create Ticket
    const [issueNotes, setIssueNotes] = useState('');
    const [changeToBroken, setChangeToBroken] = useState(true);
    const [message, setMessage] = useState('');

    // State untuk form Update Tiket
    const [updateData, setUpdateData] = useState({}); 

    useEffect(() => {
        fetchAsset();
        fetchTickets();
    }, [id]);

    const fetchAsset = async () => {
        try {
            const response = await axios.get(`http://10.1.10.2:3001/api/assets/${id}`);
            setAsset(response.data);
        } catch (error) {
            setMessage('Gagal mengambil data aset.');
        }
    };

    const fetchTickets = async () => {
        try {
            const response = await axios.get(`http://10.1.10.2:3001/api/assets/${id}/tickets`);
            setTickets(response.data);
        } catch (error) {
            console.error('Gagal mengambil tiket', error);
        }
    };

    const handleCreateTicket = async (e) => {
        e.preventDefault();
        try {
            const response = await axios.post('http://10.1.10.2:3001/api/repair-tickets', {
                asset_id: asset.id,
                issue_notes: issueNotes,
                change_to_broken: changeToBroken
            });
            setMessage(`Berhasil! Nomor Tiket: ${response.data.ticketNumber}`);
            setIssueNotes('');
            fetchAsset(); // Refresh status aset menjadi Broken jika dicentang
            fetchTickets(); // Ambil ulang daftar tiket
        } catch (error) {
            setMessage(error.response?.data?.error || 'Terjadi kesalahan.');
        }
    };

    const handleUpdateTicket = async (ticketId) => {
        const data = updateData[ticketId] || {};
        try {
            await axios.patch(`http://10.1.10.2:3001/api/repair-tickets/${ticketId}`, {
                diagnosis_notes: data.diagnosis_notes || '',
                resolution_notes: data.resolution_notes || '',
                status: 'Closed'
            });
            alert('Tiket berhasil ditutup!');
            fetchTickets(); // Refresh daftar tiket
        } catch (error) {
            alert('Gagal mengupdate tiket.');
        }
    };

    const handleUpdateChange = (ticketId, field, value) => {
        setUpdateData(prev => ({
            ...prev,
            [ticketId]: {
                ...prev[ticketId],
                [field]: value
            }
        }));
    };

    if (!asset) return <p style={{padding: '20px'}}>Memuat data aset...</p>;

    return (
        <div style={{ paddingBottom: '50px' }}>
            <h1 style={{ color: '#2c3e50', textAlign: 'center', marginBottom: '30px' }}>
                Detail Aset: {asset.unique_asset_id}
            </h1>
            
            {/* BLOK INFO ASET */}
            <div style={{ background: 'white', padding: '20px', borderRadius: '8px', marginBottom: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                <p style={{ margin: '5px 0', fontSize: '16px' }}><strong>Workstation:</strong> {asset.workstation_code} ({asset.location_name})</p>
                <p style={{ margin: '5px 0', fontSize: '16px' }}><strong>Tipe Aset:</strong> {asset.asset_type}</p>
                {/* Tampilkan SN di Info Utama jika ada */}
                {asset.serial_number && (
                    <p style={{ margin: '5px 0', fontSize: '16px' }}><strong>Serial Number:</strong> {asset.serial_number}</p>
                )}
                <p style={{ margin: '5px 0', fontSize: '16px' }}>
                    <strong>Status Kondisi:</strong> 
                    <span style={{ color: asset.device_status === 'Broken' ? 'red' : 'green', fontWeight: 'bold', marginLeft: '10px' }}>
                        {asset.device_status}
                    </span>
                </p>
            </div>

            {/* BLOK QR CODE */}
            <div style={{ background: 'white', padding: '20px', borderRadius: '8px', marginBottom: '20px', textAlign: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                <h4 style={{ color: '#7f8c8d', margin: '0 0 15px 0' }}>Label QR Aset</h4>
                <QRCodeCanvas value={asset.unique_asset_id} size={130} level={"H"} />
                <div style={{ marginTop: '15px', fontSize: '14px', fontFamily: 'monospace', color: '#34495e', lineHeight: '1.5' }}>
                    <strong>{asset.unique_asset_id}</strong><br />
                    Tipe: {asset.asset_type}<br />
                    WS: {asset.workstation_code}<br />
                    
                    {/* Tampilkan Serial Number jika ada di bawah WS */}
                    {asset.serial_number && (
                        <span>SN: {asset.serial_number}</span>
                    )}
                    
                </div>
                <button 
                    style={{ marginTop: '20px', padding: '8px 20px', cursor: 'pointer', backgroundColor: '#7f8c8d', color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold' }} 
                    onClick={() => window.print()}
                >
                    Cetak Label
                </button>
            </div>

            {/* BLOK FORM CREATE TICKET */}
            <h2 style={{ color: '#2c3e50', marginTop: '40px' }}>Lapor Kerusakan (Create Repair Ticket)</h2>
            <form onSubmit={handleCreateTicket} style={{ background: 'white', padding: '20px', borderRadius: '8px', marginBottom: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                <textarea 
                    value={issueNotes}
                    onChange={(e) => setIssueNotes(e.target.value)}
                    placeholder="Jelaskan kerusakannya di sini (minimal 10 karakter)..."
                    style={{ width: '100%', height: '80px', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '4px', resize: 'vertical' }}
                />
                <label style={{ display: 'block', marginBottom: '20px', cursor: 'pointer', fontSize: '15px' }}>
                    <input 
                        type="checkbox" 
                        checked={changeToBroken} 
                        onChange={(e) => setChangeToBroken(e.target.checked)} 
                        style={{ marginRight: '10px' }}
                    />
                    Ubah status perangkat menjadi "Broken"
                </label>
                <button type="submit" style={{ padding: '10px 20px', background: '#e74c3c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                    Buat Tiket Reparasi
                </button>
                {message && <p style={{ marginTop: '15px', fontWeight: 'bold', color: message.includes('Berhasil') ? '#27ae60' : '#e74c3c' }}>{message}</p>}
            </form>

            {/* BLOK RIWAYAT TIKET */}
            <h2 style={{ color: '#2c3e50', marginTop: '40px' }}>Riwayat Tiket Reparasi</h2>
            {tickets.length === 0 ? (
                <p style={{ background: 'white', padding: '20px', borderRadius: '8px', color: '#7f8c8d', fontStyle: 'italic', textAlign: 'center' }}>
                    Belum ada tiket reparasi untuk aset ini.
                </p>
            ) : (
                tickets.map(ticket => (
                    <div key={ticket.id} style={{ background: 'white', padding: '20px', borderRadius: '8px', marginBottom: '15px', borderLeft: ticket.status === 'Closed' ? '5px solid #27ae60' : '5px solid #f39c12', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', borderBottom: '1px solid #ecf0f1', paddingBottom: '10px' }}>
                            <strong style={{ fontSize: '16px' }}>{ticket.ticket_number}</strong>
                            <span style={{ fontWeight: 'bold', color: ticket.status === 'Closed' ? '#27ae60' : '#f39c12' }}>{ticket.status}</span>
                        </div>
                        <p style={{ margin: '0 0 15px 0', fontSize: '15px', color: '#2c3e50' }}><strong>Laporan (Issue):</strong><br/>{ticket.issue_notes}</p>
                        
                        {ticket.status === 'Closed' ? (
                            <div style={{ fontSize: '14px', background: '#f8f9fa', padding: '15px', borderRadius: '6px' }}>
                                <p style={{ margin: '0 0 8px 0' }}><strong>Diagnosis:</strong><br/>{ticket.diagnosis_notes || '-'}</p>
                                <p style={{ margin: 0 }}><strong>Resolusi (Perbaikan):</strong><br/>{ticket.resolution_notes || '-'}</p>
                            </div>
                        ) : (
                            <div style={{ background: '#f8f9fa', padding: '15px', borderRadius: '6px', marginTop: '10px' }}>
                                <input 
                                    type="text" 
                                    placeholder="Catatan Diagnosis..." 
                                    style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '4px' }}
                                    value={updateData[ticket.id]?.diagnosis_notes || ''}
                                    onChange={(e) => handleUpdateChange(ticket.id, 'diagnosis_notes', e.target.value)}
                                />
                                <input 
                                    type="text" 
                                    placeholder="Catatan Resolusi (Perbaikan)..." 
                                    style={{ width: '100%', padding: '10px', marginBottom: '15px', border: '1px solid #ccc', borderRadius: '4px' }}
                                    value={updateData[ticket.id]?.resolution_notes || ''}
                                    onChange={(e) => handleUpdateChange(ticket.id, 'resolution_notes', e.target.value)}
                                />
                                <button 
                                    onClick={() => handleUpdateTicket(ticket.id)}
                                    style={{ padding: '10px 20px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                                    Simpan & Tutup Tiket (Close)
                                </button>
                            </div>
                        )}
                    </div>
                ))
            )}
        </div>
    );
}