import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';

export default function Scanner() {
    const [scanInput, setScanInput] = useState('');
    const [scanResult, setScanResult] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const inputRef = useRef(null);

    // Menjaga fokus input agar siap menerima scan kapan saja
    useEffect(() => {
        if (inputRef.current) inputRef.current.focus();
    }, [scanResult]);

    const handleScanSubmit = async (e) => {
        e.preventDefault();
        if (!scanInput.trim()) return;

        setIsLoading(true);
        try {
            // Pastikan IP backend sesuai dengan server Anda
            const response = await axios.post(`http://10.1.10.2:3001/api/audits/dummy-session-123/scan`, {
                scanned_value: scanInput
            });
            setScanResult(response.data);
        } catch (error) {
            setScanResult({ result: 'ERROR', message: error.response?.data?.error || 'Gagal terhubung ke server.' });
        } finally {
            setIsLoading(false);
            setScanInput(''); // Bersihkan input untuk scan berikutnya
        }
    };

    return (
        <div className="scanner-page">
            <h1 style={{ color: '#2c3e50', borderBottom: '3px solid #3498db', paddingBottom: '10px', marginBottom: '25px', textAlign: 'center' }}>
    Pemindaian Aset Fisik
</h1>
            <p>Arahkan scanner ke QR Code aset. Sistem akan otomatis memproses hasil scan dalam &lt; 1 detik.</p>
            
            <form onSubmit={handleScanSubmit} className="scan-form">
                <input 
                    ref={inputRef}
                    type="text" 
                    value={scanInput}
                    onChange={(e) => setScanInput(e.target.value)}
                    placeholder="Menunggu input scanner..."
                    autoFocus
                    autoComplete="off"
                />
                <button type="submit" disabled={isLoading}>
                    {isLoading ? 'Memproses...' : 'Scan Manual (Enter)'}
                </button>
            </form>

            {scanResult && (
                <div className={`scan-result ${scanResult.result.toLowerCase()}`}>
                    <h3>Hasil: {scanResult.result}</h3>
                    {scanResult.result === 'MATCHED' ? (
                        <div>
                            <p><strong>ID Aset:</strong> {scanResult.asset.unique_asset_id}</p>
                            <p><strong>Tipe:</strong> {scanResult.asset.asset_type}</p>
                            <p><strong>Status:</strong> {scanResult.asset.device_status}</p>
                        </div>
                    ) : (
                        <p>{scanResult.message}</p>
                    )}
                </div>
            )}
        </div>
    );
}