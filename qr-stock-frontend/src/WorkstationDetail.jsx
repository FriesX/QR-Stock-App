import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function WorkstationDetail() {
    const { id } = useParams(); // Mengambil UUID dari URL
    const navigate = useNavigate();
    
    const [workstation, setWorkstation] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        setIsLoading(true);
        // Mengambil data real dari backend menggunakan ID
        axios.get(`http://10.1.10.2:3001/api/workstations/${id}`)
            .then(response => {
                setWorkstation(response.data);
                setIsLoading(false);
            })
            .catch(err => {
                console.error("Gagal mengambil detail:", err);
                setError("Data workstation tidak ditemukan.");
                setIsLoading(false);
            });
    }, [id]);

    const handleDeleteAsset = async (uniqueAssetId) => {
        const confirmDelete = window.confirm(`Yakin ingin menghapus aset ${uniqueAssetId} secara permanen dari workstation ini? (Tindakan ini akan melakukan soft-delete).`);
        if (!confirmDelete) return;

        try {
            await axios.patch(`http://10.1.10.2:3001/api/assets/${uniqueAssetId}/soft-delete`);
            
            // Perbarui state workstation untuk membuang aset yang baru saja dihapus dari tampilan
            setWorkstation(prev => ({
                ...prev,
                assets: prev.assets.filter(a => a.unique_asset_id !== uniqueAssetId)
            }));
            
            alert('Aset berhasil dihapus.');
        } catch (err) {
            console.error("Gagal menghapus aset:", err);
            alert('Terjadi kesalahan saat menghapus aset.');
        }
    };

    if (isLoading) return <p style={{ padding: '20px', textAlign: 'center' }}>Memuat data workstation...</p>;
    if (error || !workstation) return <p style={{ padding: '20px', color: 'red', textAlign: 'center' }}>{error}</p>;

    // PRD menyebutkan 5 tipe wajib: CPU, Monitor, Keyboard, Mouse, Headset
    const mandatoryTypes = ['CPU', 'Monitor', 'Keyboard', 'Mouse', 'Headset'];
    
    // Gabungkan 5 tipe wajib dengan data yang didapat dari database
    const displayAssets = mandatoryTypes.map(type => {
        const foundAsset = workstation.assets.find(a => a.asset_type === type);
        if (foundAsset) {
            return { type: type, id: foundAsset.unique_asset_id, status: foundAsset.device_status };
        } else {
            return { type: type, id: '-', status: 'Belum Ada' };
        }
    });

    return (
        <div style={{ paddingBottom: '50px' }}>
            <button 
                onClick={() => navigate(-1)} 
                style={{ marginBottom: '20px', padding: '8px 16px', cursor: 'pointer', backgroundColor: '#34495e', color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold' }}
            >
                &larr; Kembali ke Dashboard
            </button>
            
            <h1 style={{ color: '#2c3e50', textAlign: 'center', marginBottom: '5px', marginTop: '10px' }}>
                Detail Workstation: {workstation.code}
            </h1>
            <p style={{ textAlign: 'center', fontSize: '16px', color: '#7f8c8d', marginBottom: '30px' }}>
                Lokasi Fisik: <strong>{workstation.location_name}</strong>
            </p>

            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                <thead>
                    <tr style={{ borderBottom: '2px solid #ddd', textAlign: 'left', backgroundColor: '#f8f9fa' }}>
                        <th style={{ padding: '15px' }}>Tipe Aset</th>
                        <th style={{ padding: '15px' }}>Unique Asset ID</th>
                        <th style={{ padding: '15px' }}>Status</th>
                        <th style={{ padding: '15px' }}>Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    {displayAssets.map((asset, index) => (
                        <tr key={index} style={{ borderBottom: '1px solid #ddd' }}>
                            <td style={{ padding: '15px' }}><strong>{asset.type}</strong></td>
                            <td style={{ padding: '15px' }}>{asset.id}</td>
                            <td style={{ padding: '15px' }}>
                                <span style={{ 
                                    color: asset.status === 'Up Running' ? 'green' : (asset.status === 'Belum Ada' ? 'gray' : 'red'),
                                    fontWeight: asset.status !== 'Belum Ada' ? 'bold' : 'normal'
                                }}>
                                    {asset.status}
                                </span>
                            </td>
                            <td style={{ padding: '15px' }}>
                                {asset.id !== '-' ? (
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <button 
                                            onClick={() => navigate(`/asset/${asset.id}`)}
                                            style={{ padding: '6px 12px', cursor: 'pointer', backgroundColor: '#3498db', color: 'white', border: 'none', borderRadius: '4px' }}
                                        >
                                            Lihat Aset
                                        </button>
                                        <button 
                                            onClick={() => handleDeleteAsset(asset.id)}
                                            style={{ padding: '6px 12px', cursor: 'pointer', backgroundColor: '#e74c3c', color: 'white', border: 'none', borderRadius: '4px' }}
                                            title="Hapus Aset jika salah input"
                                        >
                                            Hapus
                                        </button>
                                    </div>
                                ) : (
                                    <span style={{ color: '#999', fontStyle: 'italic' }}>Belum Terdaftar</span>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}